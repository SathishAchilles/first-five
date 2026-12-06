/**
 * Customer feedback for one store: every text answer shoppers gave, on the
 * in-task card or after the task, with the session, channel and step it came from.
 */
import { CHANNEL_LABELS, type CustomerFeedbackItem, type CustomerFeedbackResponse } from "@firstfive/shared";
import type { AppContext } from "../context";
import { getOwnedProject } from "./projects";
import { inTaskAnswers, inTaskQuestionFor, intendedSteps } from "./prompts";

export async function listFeedback(ctx: AppContext, userId: string, projectId: string): Promise<CustomerFeedbackResponse> {
  const project = await getOwnedProject(ctx, userId, projectId);
  const question = inTaskQuestionFor(project);
  const sessions = await ctx.db.studySession.findMany({
    where: { study: { projectId: project.id }, status: { not: "invalid" } },
    include: {
      invite: true,
      study: { select: { id: true, name: true } },
      studyVersion: true,
      events: { where: { eventName: "ff_prompt_answered" } },
      responses: { where: { status: "answered", text: { not: null } }, include: { question: true } },
    },
    orderBy: { startedAt: "desc" },
  });
  const items: CustomerFeedbackItem[] = [];
  for (const s of sessions) {
    const base = {
      sessionId: s.id,
      studyId: s.study.id,
      studyName: s.study.name,
      participantLabel: s.invite.label + (s.isRepeat ? " (repeat)" : ""),
      sessionStatus: s.status,
      channel: s.acquisitionChannel ? CHANNEL_LABELS[s.acquisitionChannel] : null,
    };
    const steps = intendedSteps(s.studyVersion).map((st) => st.label);
    for (const e of inTaskAnswers(s.events)) {
      items.push({
        ...base,
        id: e.eventId,
        kind: "in_task",
        question,
        answer: e.prompt.answer,
        at: e.clientTimestamp.toISOString(),
        step: (e.prompt.stepIndex == null ? null : (steps[e.prompt.stepIndex] ?? null)) ?? e.pagePath,
      });
    }
    for (const r of s.responses) {
      items.push({ ...base, id: r.id, kind: "after_task", question: r.question.text, answer: r.text!, at: r.submittedAt.toISOString(), step: null });
    }
  }
  items.sort((a, b) => b.at.localeCompare(a.at));
  return { project: { id: project.id, name: project.name, isSample: project.isSample }, inTaskQuestion: question, items };
}
