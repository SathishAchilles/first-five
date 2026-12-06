/**
 * Writes the Skin & Co. sample store into one guest's workspace. Everything
 * comes from SKIN_AND_CO in @firstfive/shared so the landing page, the tour
 * and the app always agree. The project is flagged isSample and every
 * experiment isSimulated, so the UI labels it all as sample data.
 */
import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";
import { SKIN_AND_CO, type DemoSession, type StudyMetrics } from "@firstfive/shared";
import { publicId, randomToken, sha256 } from "../lib/crypto";
import { STANDARD_QUESTIONS } from "./interview";
import { IN_TASK_QUESTION } from "./prompts";

type Tx = Prisma.TransactionClient;

const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const FAR_PURGE_DAYS = 45;

function metricsOf(sessions: readonly DemoSession[]): StudyMetrics {
  const completed = sessions.filter((s) => s.completed);
  const durations = completed.map((s) => s.durationSec * 1000).sort((a, b) => a - b);
  const mid = Math.floor(durations.length / 2);
  const median = durations.length ? (durations.length % 2 ? durations[mid]! : Math.round((durations[mid - 1]! + durations[mid]!) / 2)) : null;
  const n = sessions.length;
  const rate = (num: number, den: number) => ({ numerator: num, denominator: den, percent: den ? Math.round((num / den) * 100) : null });
  const withFeedback = sessions.filter((s) => s.afterVisit).length;
  return {
    attempts: n,
    uniqueParticipants: n,
    completed: completed.length,
    dropped: n - completed.length,
    pending: 0,
    invalid: 0,
    repeatsExcluded: 0,
    finalized: n,
    completionRate: rate(completed.length, n),
    dropRate: rate(n - completed.length, n),
    medianCompletionMs: median,
    feedbackCoverage: rate(withFeedback, n),
  };
}

export async function seedDemoWorkspace(tx: Tx, userId: string, now = new Date()) {
  const d = SKIN_AND_CO;
  const origin = new URL(d.websiteUrl).origin;
  const at = (hoursAgo: number, plusSec = 0) => new Date(now.getTime() - hoursAgo * HOUR + plusSec * 1000);
  const purgeAfter = new Date(now.getTime() + FAR_PURGE_DAYS * DAY);
  const oldest = Math.max(...d.sessions.map((s) => s.startedHoursAgo));

  const project = await tx.project.create({
    data: {
      ownerId: userId,
      publicId: publicId("ffp"),
      name: d.name,
      description: `${d.tagline} Sample store: all data is fictional.`,
      websiteUrl: d.websiteUrl,
      canonicalOrigin: origin,
      // "connected" only so the sample study can be opened like a real one; the UI shows
      // isSample stores as "Sample store", and no SDK version or config ping is claimed.
      integrationStatus: "connected",
      isSample: true,
      lastSdkVersion: null,
      firstConnectedAt: at(oldest + 48),
      lastConfigPingAt: null,
      lastActivityAt: at(2),
      createdAt: at(oldest + 72),
      origins: { create: { origin, verifiedAt: at(oldest + 48) } },
      // Setup stays off: a sample store never receives real SDK traffic.
      sdkConfig: { create: { setupEnabled: false } },
    },
  });

  const study = await tx.study.create({
    data: {
      projectId: project.id,
      publicId: publicId("ffs"),
      name: d.study.name,
      status: "closed",
      participantLimit: d.sessions.length,
      promptsEnabled: true,
      launchedAt: at(oldest + 1),
      closedAt: at(1),
      createdAt: at(oldest + 24),
    },
  });
  const steps = [{ label: "Home", type: "page_reached", target: d.study.startPath }, ...d.study.milestones];
  const version = await tx.studyVersion.create({
    data: {
      studyId: study.id,
      version: 1,
      task: d.study.task,
      startPath: d.study.startPath,
      startVerified: true,
      goalType: "page_reached",
      goalTarget: d.study.goalPagePath,
      goalPagePath: d.study.goalPagePath,
      goalVerified: true,
      timeLimitSeconds: d.study.timeLimitSeconds,
      milestones: d.study.milestones as unknown as Prisma.InputJsonValue,
      publishedAt: at(oldest + 1),
    },
  });

  const invites: Prisma.ParticipantInviteCreateManyInput[] = [];
  const sessions: Prisma.StudySessionCreateManyInput[] = [];
  const events: Prisma.EventRecordCreateManyInput[] = [];
  const questions: Prisma.InterviewQuestionCreateManyInput[] = [];
  const responses: Prisma.InterviewResponseCreateManyInput[] = [];
  /** Session DB ids and the in-task answer event ids, by problem, for findings. */
  const byProblem = new Map<string, { sessionIds: string[]; quotes: { sessionId: string; responseId: string; text: string; step: string }[] }>();

  for (const s of d.sessions) {
    const inviteId = randomUUID();
    const sessionId = randomUUID();
    const startedAt = at(s.startedHoursAgo);
    const endAt = new Date(startedAt.getTime() + s.durationSec * 1000);
    invites.push({ id: inviteId, studyId: study.id, participantKey: publicId("p", 16), label: s.label, tokenHash: sha256(randomToken()) });
    let goalEventId: string | null = null;
    let seq = 0;
    for (const e of s.events) {
      const eventId = `demo_${randomUUID()}`;
      if (e.name === "ff_goal_reached") goalEventId = eventId;
      const prompt = e.prompt
        ? {
            prompt_id: randomUUID(),
            trigger: e.prompt.trigger,
            step_index: e.prompt.stepIndex,
            ...(e.prompt.answer ? { answer_kind: "text", answer: e.prompt.answer } : {}),
          }
        : null;
      events.push({
        eventId,
        projectId: project.id,
        mode: "live",
        studySessionId: sessionId,
        eventName: e.name,
        clientSequence: seq++,
        clientTimestamp: new Date(startedAt.getTime() + e.offsetSec * 1000),
        receivedAt: new Date(startedAt.getTime() + e.offsetSec * 1000 + 400),
        pagePath: e.path,
        elementKey: e.elementKey ?? null,
        elementType: e.elementKey ? "button" : null,
        elementLabel: e.label ?? null,
        properties: prompt ? ({ prompt } as Prisma.InputJsonValue) : Prisma.JsonNull,
        purgeAfter,
      });
      if (s.problem && e.name === "ff_prompt_answered" && e.prompt?.answer) {
        const entry = byProblem.get(s.problem) ?? { sessionIds: [], quotes: [] };
        entry.quotes.push({ sessionId, responseId: eventId, text: e.prompt.answer, step: steps[e.prompt.stepIndex]?.label ?? "Product page" });
        byProblem.set(s.problem, entry);
      }
    }
    if (s.problem) {
      const entry = byProblem.get(s.problem) ?? { sessionIds: [], quotes: [] };
      entry.sessionIds.push(sessionId);
      byProblem.set(s.problem, entry);
    }
    sessions.push({
      id: sessionId,
      publicId: publicId("ffx"),
      studyId: study.id,
      studyVersionId: version.id,
      inviteId,
      status: s.completed ? "completed" : "dropped",
      consentAt: startedAt,
      consentTextVersion: "demo",
      startedAt,
      deadlineAt: new Date(startedAt.getTime() + d.study.timeLimitSeconds * 1000),
      launchExchangedAt: startedAt,
      lastEventAt: endAt,
      goalVerifiedAt: s.completed ? endAt : null,
      verifiedGoalEventId: goalEventId,
      finalizedAt: endAt,
      finalReason: s.completed ? "goal_verified" : "gave_up",
      feedbackStatus: s.afterVisit ? "submitted" : "skipped",
      acquisitionChannel: s.channel,
      utmSource: s.utm?.source ?? null,
      utmMedium: s.utm?.medium ?? null,
      utmCampaign: s.utm?.campaign ?? null,
      hasGclid: s.hasGclid,
      hasFbclid: s.hasFbclid,
      referrerDomain: s.referrerDomain,
      createdAt: startedAt,
    });
    if (s.afterVisit) {
      const q1 = randomUUID();
      const q2 = randomUUID();
      const answeredAt = new Date(endAt.getTime() + 30_000);
      questions.push(
        { id: q1, studySessionId: sessionId, questionKey: "q1_ease", position: 1, kind: "ease_scale", text: STANDARD_QUESTIONS.q1_ease.text, source: "standard", displayedAt: endAt },
        { id: q2, studySessionId: sessionId, questionKey: "q2_context", position: 2, kind: "open_text", text: STANDARD_QUESTIONS.q2_context.fallbackText, source: "fallback", displayedAt: endAt },
      );
      responses.push(
        { studySessionId: sessionId, questionId: q1, status: "answered", choice: s.completed ? "3" : "2", submittedAt: answeredAt },
        { studySessionId: sessionId, questionId: q2, status: "answered", text: s.afterVisit, submittedAt: answeredAt },
      );
    }
  }

  await tx.participantInvite.createMany({ data: invites });
  await tx.studySession.createMany({ data: sessions });
  await tx.eventRecord.createMany({ data: events });
  await tx.interviewQuestion.createMany({ data: questions });
  await tx.interviewResponse.createMany({ data: responses });

  const metrics = metricsOf(d.sessions);
  const report = await tx.report.create({
    data: {
      studyId: study.id,
      studyVersion: 1,
      source: "ux_director",
      status: "approved",
      title: d.report.title,
      summary: d.report.summary,
      metricsSnapshot: metrics as unknown as Prisma.InputJsonValue,
      snapshotAt: at(1),
      sessionsIncluded: d.sessions.length,
      createdAt: at(1),
    },
  });

  const findingIdByProblem = new Map<string, string>();
  for (const [i, p] of d.problems.entries()) {
    const opp = d.opportunities.find((o) => o.problem === p.key)!;
    const ev = byProblem.get(p.key)!;
    const finding = await tx.reportFinding.create({
      data: {
        reportId: report.id,
        position: i,
        title: p.title,
        observed: `${p.affectedSessions} of ${p.outOf} shoppers showed this at the ${p.step.toLowerCase()} step. ${p.summary}`,
        quotes: dedupeQuotes(ev.quotes).slice(0, 6) as unknown as Prisma.InputJsonValue,
        interpretation: p.summary,
        evidenceStrength: p.evidenceStrength,
        suggestion: opp.suggestion,
        retestMetric: "Purchase conversion",
        confidenceScore: p.evidenceStrength === "supported" ? 86 : 68,
        recommendationScore: p.evidenceStrength === "supported" ? 82 : 64,
        supportingSessionIds: ev.sessionIds,
        source: "ux_director",
        createdAt: at(1),
      },
    });
    findingIdByProblem.set(p.key, finding.id);
  }
  await tx.reportApproval.create({
    data: { reportId: report.id, reportRevision: 1, decision: "approved", channel: "first_five", reviewerId: userId, note: "Sample approval for the demo store.", createdAt: at(1) },
  });

  const oppIds = new Map<string, string>();
  for (const o of d.opportunities) {
    const p = d.problems.find((x) => x.key === o.problem)!;
    const ev = byProblem.get(o.problem)!;
    const row = await tx.opportunity.create({
      data: {
        projectId: project.id,
        studyId: study.id,
        findingId: findingIdByProblem.get(o.problem)!,
        title: o.title,
        problem: p.title,
        suggestion: o.suggestion,
        step: p.step,
        quotes: dedupeQuotes(ev.quotes).slice(0, 6) as unknown as Prisma.InputJsonValue,
        supportingSessionIds: ev.sessionIds,
        affectedCount: ev.sessionIds.length,
        totalSessions: p.outOf,
        evidenceStrength: p.evidenceStrength,
        action: o.action,
        impact: o.impact,
        effort: o.effort,
        status: o.status,
        learning: o.learning,
        createdAt: at(1),
      },
    });
    oppIds.set(o.key, row.id);
  }

  for (const e of d.experiments) {
    await tx.experiment.create({
      data: {
        projectId: project.id,
        opportunityId: oppIds.get(e.opportunity) ?? null,
        name: e.name,
        hypothesis: e.hypothesis,
        hypothesisSource: "demo",
        changeDescription: e.changeDescription,
        primaryMetric: e.primaryMetric,
        secondaryMetrics: [...e.secondaryMetrics],
        minSamplePerVariant: e.minSamplePerVariant,
        status: e.status,
        approvedById: userId,
        approvedAt: new Date(now.getTime() - (e.startedDaysAgo + 1) * DAY),
        startedAt: new Date(now.getTime() - e.startedDaysAgo * DAY),
        completedAt: e.completedDaysAgo == null ? null : new Date(now.getTime() - e.completedDaysAgo * DAY),
        decision: e.decision,
        learning: e.learning,
        isSimulated: true,
        createdAt: new Date(now.getTime() - (e.startedDaysAgo + 2) * DAY),
        variants: {
          create: e.variants.map((v, i) => ({ key: v.key, name: v.name, description: v.description, position: i, results: v.results as Prisma.InputJsonValue })),
        },
      },
    });
  }

  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  await tx.channelPerformance.createMany({
    data: d.channelDays.map((r) => ({
      projectId: project.id,
      date: new Date(today.getTime() - r.dayOffset * DAY),
      channel: r.channel,
      visitors: r.visitors,
      orders: r.orders,
      revenue: new Prisma.Decimal(r.revenue),
      spend: r.spend ? new Prisma.Decimal(r.spend) : null,
    })),
  });

  return { projectId: project.id, studyId: study.id, reportId: report.id };
}

function dedupeQuotes<T extends { text: string }>(quotes: T[]): T[] {
  const seen = new Set<string>();
  return quotes.filter((q) => (seen.has(q.text) ? false : (seen.add(q.text), true)));
}

/** The in-task question the SDK shows; exported so surfaces can quote it accurately. */
export const DEMO_IN_TASK_QUESTION = IN_TASK_QUESTION;
