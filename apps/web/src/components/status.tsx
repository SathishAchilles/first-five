import {
  FEEDBACK_STATUS_LABELS,
  INTEGRATION_STATUS_LABELS,
  PROVIDER_STATUS_LABELS,
  REPORT_STATUS_LABELS,
  SESSION_STATUS_LABELS,
  STUDY_STATUS_LABELS,
  VELORA,
  type FeedbackStatus,
  type IntegrationStatus,
  type ProviderStatus,
  type ReportStatus,
  type SessionStatus,
  type StudyStatus,
} from "@firstfive/shared";
import { Pill } from "./ui";

type Tone = Parameters<typeof Pill>[0]["tone"];

export function IntegrationBadge({ status }: { status: IntegrationStatus }) {
  const tone: Record<IntegrationStatus, Tone> = {
    setup_not_started: "neutral",
    awaiting_connection: "warning",
    verification_needed: "info",
    connected: "success",
    connection_issue: "danger",
  };
  return (
    <Pill tone={tone[status]} dot>
      {INTEGRATION_STATUS_LABELS[status]}
    </Pill>
  );
}

export function StudyBadge({ status }: { status: StudyStatus }) {
  const tone: Record<StudyStatus, Tone> = {
    draft: "neutral",
    ready: "info",
    active: "success",
    paused: "warning",
    full: "accent",
    closed: "neutral",
    expired: "neutral",
  };
  return (
    <Pill tone={tone[status]} dot>
      {STUDY_STATUS_LABELS[status]}
    </Pill>
  );
}

export function SessionBadge({ status }: { status: SessionStatus }) {
  const tone: Record<SessionStatus, Tone> = { pending: "info", completed: "success", dropped: "warning", invalid: "neutral" };
  return <Pill tone={tone[status]}>{SESSION_STATUS_LABELS[status]}</Pill>;
}

export function FeedbackBadge({ status }: { status: FeedbackStatus }) {
  const tone: Record<FeedbackStatus, Tone> = { submitted: "accent", awaiting: "info", skipped: "neutral", unavailable: "neutral", not_prompted: "neutral" };
  return <Pill tone={tone[status]}>{FEEDBACK_STATUS_LABELS[status]}</Pill>;
}

export function ReportBadge({ status }: { status: ReportStatus }) {
  const tone: Record<ReportStatus, Tone> = {
    not_generated: "neutral",
    processing: "info",
    draft: "neutral",
    awaiting_review: "warning",
    revision_requested: "warning",
    approved: "success",
    rejected: "danger",
    published: "accent",
    failed: "danger",
    ready: "success",
  };
  return (
    <Pill tone={tone[status]} dot>
      {REPORT_STATUS_LABELS[status]}
    </Pill>
  );
}

export function ProviderBadge({ status }: { status: ProviderStatus }) {
  const tone: Record<ProviderStatus, Tone> = {
    not_configured: "neutral",
    configured: "info",
    verification_pending: "warning",
    verified: "success",
    error: "danger",
  };
  return (
    <Pill tone={tone[status]} dot>
      {PROVIDER_STATUS_LABELS[status]}
    </Pill>
  );
}

/** What each sample-store channel's shoppers are called when a problem's evidence pool is that channel. */
const SAMPLE_COHORT: Partial<Record<string, string>> = { organic_search: "sensitive-skin", referral: "creator", instagram_ads: "Instagram" };

/**
 * "9 of 40 sensitive-skin shoppers" when the evidence pool is one channel's shoppers on the sample store,
 * otherwise "N of M shoppers". Counts are people, never "sessions".
 */
export function evidenceCount(o: { title: string; affectedCount: number; totalSessions: number }, isSample: boolean): string {
  let cohort: string | undefined;
  if (isSample) {
    const opp = VELORA.opportunities.find((x) => x.title === o.title);
    const problem = opp && VELORA.problems.find((p) => p.key === opp.problem);
    if (problem?.channel && problem.outOf === o.totalSessions) cohort = SAMPLE_COHORT[problem.channel];
  }
  return `${o.affectedCount} of ${o.totalSessions} ${cohort ? `${cohort} ` : ""}shoppers`;
}
