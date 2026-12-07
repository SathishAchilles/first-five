import { INTEGRATION_STATUS_HELP, type ConnectionCheck, type CustomerFeedbackResponse, type SessionListItem, type DiscoveryResponse, type ProjectDetail, type SetupLaunchResponse, type StudySummary } from "@firstfive/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, ExternalLink, FileSearch, MousePointerClick, Plus, RefreshCw, Smartphone, Trash2 } from "lucide-react";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { Link, Navigate, Route, Routes, useNavigate, useParams } from "react-router-dom";
import { AcquisitionTab } from "./Acquisition";
import { OpportunitiesTab, OpportunityDetail } from "./Opportunities";
import { ExperimentsTab } from "./Experiments";
import { CustomerFeedbackTab } from "./CustomerFeedback";
import { OverviewTab } from "./Overview";
import { IntegrationBadge } from "../../components/status";
import { SampleDataNote } from "../../components/demo";
import {
  Alert,
  Button,
  Card,
  CardHeader,
  CodeBlock,
  CopyButton,
  EmptyState,
  ErrorState,
  Field,
  Input,
  LinkButton,
  PageHeader,
  Pill,
  Spinner,
  Tabs,
} from "../../components/ui";
import { api, del, errorMessage, fieldErrors, post } from "../../lib/api";
import { formatDateTime, formatDuration, hostOf, timeAgo } from "../../lib/format";
import { PLATFORM_LABELS, isUnstableElementKey, pathLabel } from "../../lib/platform";

export function WebsiteDetailPage() {
  const { id } = useParams();
  const q = useQuery({ queryKey: ["project", id], queryFn: () => api<ProjectDetail>(`/api/projects/${id}`) });
  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorState message={errorMessage(q.error)} onRetry={() => q.refetch()} />;
  const p = q.data!;
  return (
    <>
      <PageHeader
        eyebrow={p.isSample ? undefined : <Link to="/app/websites" className="hover:text-ink">← Stores</Link>}
        title={p.name}
        description={
          <span className="inline-flex flex-wrap items-center gap-2">
            {p.isSample ? (
              // The sample store's address is fictional, so it isn't a link.
              <span>{hostOf(p.websiteUrl)}</span>
            ) : p.app ? (
              <span className="inline-flex items-center gap-1">
                <Smartphone className="h-3.5 w-3.5" aria-hidden /> {PLATFORM_LABELS[p.platform]} · <code className="font-mono text-[13px]">{p.app.appId}</code>
              </span>
            ) : (
              <a href={p.websiteUrl} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 hover:text-ink">
                {hostOf(p.websiteUrl)} <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              </a>
            )}
            {p.isSample ? <Pill>Sample store</Pill> : <IntegrationBadge status={p.integrationStatus} />}
          </span>
        }
        action={
          p.integrationStatus === "connected" && !p.isSample ? (
            <LinkButton to={`/app/tests/new?website=${p.id}`} icon={Plus}>
              Set up a test
            </LinkButton>
          ) : undefined
        }
      />
      {/* The sample store is the only store a guest sees, so the top navigation is its one navigation. */}
      {!p.isSample && (
      <div className="mb-6">
        <Tabs
          tabs={[
            { to: `/app/websites/${p.id}/overview`, label: "Overview" },
            { to: `/app/websites/${p.id}/opportunities`, label: "Opportunities" },
            { to: `/app/websites/${p.id}/experiments`, label: "Experiments" },
            { to: `/app/websites/${p.id}/acquisition`, label: "Analytics" },
            // The sample store is fictional: there is nothing to install or configure.
            ...(p.isSample
              ? []
              : [
                  { to: `/app/websites/${p.id}`, label: "Connect", end: true },
                  { to: `/app/websites/${p.id}/journey`, label: "Setup walkthrough" },
                  { to: `/app/websites/${p.id}/settings`, label: "Settings" },
                ]),
          ]}
        />
      </div>
      )}
      <Routes>
        <Route index element={p.isSample ? <Navigate to="overview" replace /> : <InstallTab project={p} />} />
        <Route path="overview" element={<OverviewTab project={p} />} />
        <Route path="journey" element={p.isSample ? <Navigate to="../overview" replace /> : <JourneyTab project={p} />} />
        <Route path="analytics" element={<Navigate to="../acquisition" replace />} />
        <Route path="tests" element={<AnalyticsSection project={p}><ShopperJourneysTab project={p} /></AnalyticsSection>} />
        <Route path="acquisition" element={<AnalyticsSection project={p}><AcquisitionTab project={p} /></AnalyticsSection>} />
        <Route path="feedback" element={<AnalyticsSection project={p}><CustomerFeedbackTab project={p} /></AnalyticsSection>} />
        <Route path="opportunities" element={<OpportunitiesTab project={p} />} />
        <Route path="opportunities/:opportunityId" element={<OpportunityDetail project={p} />} />
        <Route path="experiments/*" element={<ExperimentsTab project={p} />} />
        <Route path="settings" element={p.isSample ? <Navigate to="../overview" replace /> : <WebsiteSettingsTab project={p} />} />
      </Routes>
    </>
  );
}

function InstallTab({ project: p }: { project: ProjectDetail }) {
  const qc = useQueryClient();
  const [check, setCheck] = useState<ConnectionCheck | null>(null);
  const markCopied = () => {
    post(`/api/projects/${p.id}/snippet-copied`).then(() => qc.invalidateQueries({ queryKey: ["project", p.id] }));
  };
  const checkMut = useMutation({
    mutationFn: () => post<ConnectionCheck>(`/api/projects/${p.id}/check-connection`),
    onSuccess: (r) => {
      setCheck(r);
      qc.invalidateQueries({ queryKey: ["project", p.id] });
      qc.invalidateQueries({ queryKey: ["projects"] });
    },
  });
  const status = check?.integrationStatus ?? p.integrationStatus;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_20rem]">
      {p.app ? (
        <AppInstall project={p} />
      ) : (
        <div className="space-y-6">
          <Card>
            <CardHeader title="Add First Five to your website" description="Copy this code into your website's shared layout, then publish the update." />
            <div className="space-y-4 p-5 sm:p-6">
              {p.snippet.isPreview && (
                <Alert tone="warning" title="Setup preview">
                  The First Five script address hasn't been configured on this server yet, so this snippet shows a placeholder address. Your project ID is
                  real and won't change.
                </Alert>
              )}
              <CodeBlock code={p.snippet.html} label="Installation snippet" />
              <div className="flex flex-wrap gap-2">
                <CopyButton text={p.snippet.html} label="Copy code" copiedLabel="Code copied" variant="primary" size="md" onCopied={markCopied} />
              </div>
              <ol className="list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-ink-soft">
                <li>Paste the code into the layout that every page of your website shares (for example, inside the &lt;head&gt;).</li>
                <li>Publish or deploy the change.</li>
                <li>Come back here and choose “Check connection”.</li>
              </ol>
            </div>
          </Card>
          <Card>
            <CardHeader title="Using an AI coding assistant?" description="Paste this prompt into Lovable, Cursor or a similar AI coding assistant." />
            <div className="space-y-3 p-5 sm:p-6">
              <div className="rounded-lg border border-line bg-canvas p-4 text-sm leading-relaxed text-ink-soft whitespace-pre-line">{p.snippet.assistantPrompt}</div>
              <CopyButton text={p.snippet.assistantPrompt} label="Copy prompt" onCopied={markCopied} />
            </div>
          </Card>
        </div>
      )}
      <div className="space-y-6">
        <Card className="p-5">
          <h2 className="text-sm font-semibold">Connection status</h2>
          <div className="mt-3">
            <IntegrationBadge status={status} />
          </div>
          <p className="mt-3 text-sm leading-relaxed text-ink-muted">{INTEGRATION_STATUS_HELP[status]}</p>
          {(check?.lastIssue ?? p.lastIssue) && status === "connection_issue" && (
            <Alert tone="danger" className="mt-3">
              {check?.lastIssue ?? p.lastIssue}
            </Alert>
          )}
          <dl className="mt-4 space-y-2 text-sm">
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">{p.app ? "SDK loaded" : "Script loaded"}</dt>
              <dd>{timeAgo(check?.lastConfigPingAt ?? p.lastConfigPingAt)}</dd>
            </div>
            <div className="flex justify-between gap-2">
              <dt className="text-ink-muted">Last activity</dt>
              <dd>{timeAgo(check?.lastActivityAt ?? p.lastActivityAt)}</dd>
            </div>
          </dl>
          <Button className="mt-4 w-full" variant="secondary" icon={RefreshCw} loading={checkMut.isPending} onClick={() => checkMut.mutate()}>
            Check connection
          </Button>
          {checkMut.error && <p className="mt-2 text-sm text-danger">{errorMessage(checkMut.error)}</p>}
          {check && <p className="mt-2 text-xs text-ink-muted">Checked {formatDateTime(check.checkedAt)}</p>}
          {status === "verification_needed" && (
            <LinkButton to={`/app/websites/${p.id}/journey`} className="mt-3 w-full">
              Show us the journey
            </LinkButton>
          )}
        </Card>
        <Card className="p-5 text-sm">
          <h2 className="font-semibold">Project ID</h2>
          <p className="mt-1 text-ink-muted">Public identifier for this {p.app ? "app" : "website"}. It isn't a password.</p>
          <code className="mt-2 block break-all rounded bg-canvas px-2 py-1 font-mono text-[13px]">{p.publicId}</code>
        </Card>
      </div>
    </div>
  );
}

function JourneyTab({ project: p }: { project: ProjectDetail }) {
  const q = useQuery({
    queryKey: ["discovery", p.id],
    queryFn: () => api<DiscoveryResponse>(`/api/projects/${p.id}/discovery`),
    refetchInterval: (query) => (query.state.data?.activeSetupSession ? 5000 : false),
  });
  const [launch, setLaunch] = useState<SetupLaunchResponse | null>(null);
  const start = useMutation({
    mutationFn: () => post<SetupLaunchResponse>(`/api/projects/${p.id}/setup-sessions`),
    onSuccess: (r) => {
      setLaunch(r);
      // Apps open from a phone: show a QR code and pairing code instead of a new tab.
      if (!p.app) window.open(r.launchUrl, "_blank", "noopener,noreferrer");
      q.refetch();
    },
  });
  const label = pathLabel(p.platform);

  if (q.isLoading) return <Spinner />;
  if (q.error) return <ErrorState message={errorMessage(q.error)} onRetry={() => q.refetch()} />;
  const d = q.data!;
  const elementsByPage = d.elements.reduce<Record<string, typeof d.elements>>((acc, e) => {
    (acc[e.pagePath] ??= []).push(e);
    return acc;
  }, {});

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader
          title="Show us the journey you want to test"
          description={`Open your ${p.app ? "app" : "website"} and walk through the part you want to test. We'll use the activity we receive to help you choose a starting point and goal.`}
        />
        <div className="flex flex-wrap items-center gap-3 p-5 sm:p-6">
          <Button icon={p.app ? Smartphone : ExternalLink} loading={start.isPending} onClick={() => start.mutate()}>
            {p.app ? "Start setup" : "Open my website"}
          </Button>
          {d.activeSetupSession && <Pill tone="info" dot>Walkthrough open · {d.activeSetupSession.eventCount} activities received</Pill>}
          {start.error && <p className="w-full text-sm text-danger">{errorMessage(start.error)}</p>}
          {launch && p.app && <SetupQr launch={launch} />}
          {launch && !p.app && (
            <p className="w-full text-sm text-ink-muted">
              If a new tab didn't open,{" "}
              <a href={launch.launchUrl} target="_blank" rel="noreferrer noopener" className="font-medium text-accent underline">
                open your website here
              </a>
              . This link works once and expires in 10 minutes.
            </p>
          )}
        </div>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <div className="text-sm text-ink-muted">{label}s discovered</div>
          <div className="mt-1 text-3xl font-semibold tabular-nums">{d.pages.length}</div>
        </Card>
        <Card className="p-5">
          <div className="text-sm text-ink-muted">{p.app ? "Tappable elements discovered" : "Buttons and links discovered"}</div>
          <div className="mt-1 text-3xl font-semibold tabular-nums">{d.elements.length}</div>
        </Card>
        <Card className="p-5">
          <div className="text-sm text-ink-muted">Last activity received</div>
          <div className="mt-1 text-lg font-semibold">{timeAgo(d.lastActivityAt)}</div>
          <div className="mt-1">
            <IntegrationBadge status={d.integrationStatus} />
          </div>
        </Card>
      </div>

      {d.pages.length === 0 ? (
        <Card>
          <EmptyState
            icon={FileSearch}
            title={`We haven't discovered any ${label.toLowerCase()}s yet.`}
            description={
              p.app
                ? "Once the SDK is installed, start setup and walk through the journey in your app. Screens appear as your app reports them (call FirstFive.screen on iOS)."
                : "Once First Five is connected, open your website and walk through the journey you want to test."
            }
          />
        </Card>
      ) : (
        <Card>
          <CardHeader title="What we've seen" description={`Only ${label.toLowerCase()}s and elements actually observed during your walkthrough appear here.`} />
          {d.elements.some((e) => isUnstableElementKey(e.elementKey)) && (
            <Alert tone="warning" className="mx-5 mt-4 sm:mx-6">
              Some elements have no identifier, so we made one up. Those keys can change when your app changes. Give them an identifier (see Connect) before using them as goals.
            </Alert>
          )}
          <ul className="divide-y divide-line">
            {d.pages.map((page) => (
              <li key={page.path} className="px-5 py-4 sm:px-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <code className="font-mono text-sm font-medium">{page.path}</code>
                  <span className="text-xs text-ink-muted">Last seen {timeAgo(page.lastSeenAt)}</span>
                </div>
                {elementsByPage[page.path]?.length ? (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {elementsByPage[page.path]!.map((e) => (
                      <li key={e.id} className="inline-flex items-center gap-1.5 rounded-md border border-line bg-canvas px-2 py-1 text-xs">
                        {e.wasClicked && <MousePointerClick className="h-3 w-3 text-accent" aria-label="Clicked during walkthrough" />}
                        <span className="font-medium">{e.safeLabel ?? e.elementKey}</span>
                        <span className="text-ink-muted">· {e.elementType}</span>
                        {isUnstableElementKey(e.elementKey) && (
                          <Pill tone="warning" className="ml-1">
                            <AlertTriangle className="h-3 w-3" aria-hidden /> Unstable · add an identifier
                          </Pill>
                        )}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-ink-muted">No interactive elements reported on this {label.toLowerCase()}.</p>
                )}
              </li>
            ))}
          </ul>
          {d.customEvents.length > 0 && (
            <div className="border-t border-line px-5 py-4 text-sm sm:px-6">
              <span className="font-medium">Custom completion events seen: </span>
              {d.customEvents.map((c) => (
                <code key={c.eventName} className="mr-2 font-mono text-[13px]">
                  {c.eventName}
                </code>
              ))}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

const PAGE_SIZE = 20;

/** Every shopper visit we followed on this store, newest study first, each linking to its timeline. */
function ShopperJourneysTab({ project: p }: { project: ProjectDetail }) {
  const [limit, setLimit] = useState(PAGE_SIZE);
  const studies = useQuery({ queryKey: ["project-studies", p.id], queryFn: () => api<{ studies: StudySummary[] }>(`/api/projects/${p.id}/studies`) });
  const ids = studies.data?.studies.map((s) => s.id) ?? [];
  const sessions = useQuery({
    queryKey: ["project-sessions", p.id, ids.join(",")],
    enabled: ids.length > 0,
    queryFn: async () => {
      const lists = await Promise.all(ids.map((id) => api<{ sessions: (SessionListItem & { channel?: string | null })[] }>(`/api/studies/${id}/sessions`)));
      return lists.flatMap((l, i) => l.sessions.map((s) => ({ ...s, studyId: ids[i]! })));
    },
  });
  const feedback = useQuery({ queryKey: ["feedback", p.id], queryFn: () => api<CustomerFeedbackResponse>(`/api/projects/${p.id}/feedback`) });

  if (studies.isLoading || (ids.length > 0 && sessions.isLoading)) return <Spinner />;
  const failed = studies.error ?? sessions.error;
  if (failed) return <ErrorState message={errorMessage(failed)} onRetry={() => (studies.error ? studies.refetch() : sessions.refetch())} />;
  const rows = (sessions.data ?? []).filter((s) => !s.isRepeat && s.status !== "invalid");
  if (!rows.length) {
    return (
      <Card>
        <EmptyState
          icon={Plus}
          title="No shopper journeys yet"
          description="Choose one important task, like finding a product and buying it, and invite shoppers to try it."
          action={p.isSample ? undefined : <LinkButton to={`/app/tests/new?website=${p.id}`}>Set up a test</LinkButton>}
        />
      </Card>
    );
  }
  // Channel and the first answer come from the feedback list, joined on the session.
  const bySession = new Map<string, { channel: string | null; answer: string | null }>();
  for (const i of feedback.data?.items ?? []) {
    const cur = bySession.get(i.sessionId);
    if (!cur) bySession.set(i.sessionId, { channel: i.channel, answer: i.answer });
    else if (!cur.channel && i.channel) cur.channel = i.channel;
  }
  const sorted = [...rows].sort((a, b) => a.participantLabel.localeCompare(b.participantLabel, undefined, { numeric: true }));
  const bought = rows.filter((s) => s.status === "completed").length;
  return (
    <div className="space-y-4">
      {p.isSample && <SampleDataNote />}
      <Card>
        <CardHeader
          title="Journeys we followed"
          description={`${rows.length} shoppers agreed to share their visit, and ${bought} of them bought. They chose to take part, so their purchase rate is not the store's conversion rate.`}
        />
        <ul className="divide-y divide-line">
          {sorted.slice(0, limit).map((s) => {
            const extra = bySession.get(s.id);
            const channel = s.channel ?? extra?.channel ?? null;
            const answer = extra?.answer ?? null;
            const done = s.status === "completed";
            return (
              <li key={s.id}>
                <Link
                  to={`/app/tests/${s.studyId}/participants/${s.id}`}
                  className="flex flex-wrap items-center gap-x-3 gap-y-0.5 px-5 py-3 hover:bg-canvas focus-visible:bg-canvas focus-visible:outline-none sm:grid sm:grid-cols-[9rem_10rem_6rem_5rem_1fr] sm:gap-3 sm:px-6"
                >
                  <span className="font-medium text-ink">{s.participantLabel}</span>
                  <span className="text-sm text-ink-soft">{channel ?? "Channel not known"}</span>
                  <span>
                    <Pill tone={done ? "success" : s.status === "pending" ? "neutral" : "warning"}>{done ? "Bought" : s.status === "pending" ? "Still shopping" : "Left"}</Pill>
                  </span>
                  <span className="text-sm tabular-nums text-ink-soft">{formatDuration(s.durationMs)}</span>
                  <span className="w-full truncate text-sm text-ink-muted sm:w-auto">{answer ? `“${answer}”` : "No answer"}</span>
                </Link>
              </li>
            );
          })}
        </ul>
        {sorted.length > limit && (
          <div className="border-t border-line px-5 py-3 sm:px-6">
            <Button variant="secondary" size="sm" onClick={() => setLimit((n) => n + PAGE_SIZE)}>
              Show more ({sorted.length - limit} left)
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}

function WebsiteSettingsTab({ project: p }: { project: ProjectDetail }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [origin, setOrigin] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const add = useMutation({
    mutationFn: () => post<ProjectDetail>(`/api/projects/${p.id}/origins`, { origin }),
    onSuccess: () => {
      setOrigin("");
      setErr(null);
      qc.invalidateQueries({ queryKey: ["project", p.id] });
    },
    onError: (e) => setErr(fieldErrors(e).websiteUrl ?? errorMessage(e)),
  });
  const remove = useMutation({
    mutationFn: (o: string) => del<ProjectDetail>(`/api/projects/${p.id}/origins`, { origin: o }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["project", p.id] }),
  });
  const destroy = useMutation({
    mutationFn: () => del(`/api/projects/${p.id}`),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["projects"] });
      navigate("/app/websites");
    },
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    add.mutate();
  };
  return (
    <div className="space-y-6">
      {p.app ? (
        <Card>
          <CardHeader title="App" description="First Five accepts activity only from this app. To change these settings, create a new project." />
          <dl className="divide-y divide-line text-sm">
            {[
              [p.platform === "ios" ? "Bundle ID" : "Application ID", p.app.appId],
              ["Launch link", p.app.launchLinkBase],
              ["Custom scheme", p.app.customScheme],
              ["Install link", p.app.installUrl],
              ["Install instructions", p.app.installInstructions],
            ]
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="flex flex-wrap justify-between gap-2 px-5 py-3 sm:px-6">
                  <dt className="text-ink-muted">{k}</dt>
                  <dd className="break-all font-mono text-[13px]">{v}</dd>
                </div>
              ))}
          </dl>
        </Card>
      ) : (
        <Card>
          <CardHeader title="Allowed website addresses" description="First Five only accepts activity from these addresses. Add others if your product runs on more than one domain." />
          <ul className="divide-y divide-line">
            {p.origins.map((o) => (
              <li key={o.origin} className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-sm sm:px-6">
                <code className="font-mono">{o.origin}</code>
                <span className="flex items-center gap-3">
                  {o.verifiedAt ? <Pill tone="success">Activity received</Pill> : <Pill>No activity yet</Pill>}
                  {o.origin !== p.canonicalOrigin && (
                    <Button size="sm" variant="ghost" icon={Trash2} aria-label={`Remove ${o.origin}`} onClick={() => remove.mutate(o.origin)} />
                  )}
                </span>
              </li>
            ))}
          </ul>
          <form onSubmit={submit} className="flex flex-wrap items-end gap-3 border-t border-line p-5 sm:px-6">
            <div className="min-w-[16rem] flex-1">
              <Field label="Add an address" error={err ?? undefined}>
                {(f) => <Input {...f} placeholder="https://app.example.com" value={origin} onChange={(e) => setOrigin(e.target.value)} />}
              </Field>
            </div>
            <Button type="submit" variant="secondary" loading={add.isPending} disabled={!origin.trim()}>
              Add
            </Button>
          </form>
        </Card>
      )}
      <Card className="p-5 sm:p-6">
        <h2 className="font-semibold">Delete this store</h2>
        <p className="mt-1 text-sm text-ink-muted">Deletes the store, its shopper journeys, feedback and reports. This can't be undone.</p>
        <Button
          variant="danger"
          className="mt-4"
          icon={Trash2}
          loading={destroy.isPending}
          onClick={() => {
            if (window.confirm(`Delete ${p.name} and all of its journeys and results? This can't be undone.`)) destroy.mutate();
          }}
        >
          Delete store
        </Button>
        {destroy.error && <p className="mt-2 text-sm text-danger">{errorMessage(destroy.error)}</p>}
      </Card>
    </div>
  );
}

// Package addresses for the native and cross-platform SDKs (developed in their own repositories).
const SDK_PACKAGES = {
  ios: { title: "Swift Package Manager", step: "In Xcode, choose File → Add Package Dependencies and enter:", code: "https://github.com/firstfive/firstfive-ios" },
  android: { title: "Gradle", step: "Add the dependency to your app module's build.gradle.kts:", code: 'implementation("com.firstfive:firstfive-android:1.0.0")' },
  reactNative: { title: "React Native", step: "Install the package, then rebuild your development build (Expo Go isn't supported):", code: "npm i @firstfive/react-native" },
  flutter: { title: "Flutter", step: "Add the package:", code: "flutter pub add firstfive_flutter" },
} as const;

/** Where each framework takes the identifier First Five uses as an element key (design D4). */
const TAGGING_GUIDE: [string, string][] = [
  ["iOS (UIKit and SwiftUI)", "accessibilityIdentifier"],
  ["Android views", "android:tag starting with ff:, or the view's resource ID"],
  ["Jetpack Compose", "Modifier.testTag"],
  ["React Native", "testID"],
  ["Flutter", "ValueKey<String> or Semantics(identifier:)"],
];

function AppInstall({ project: p }: { project: ProjectDetail }) {
  const packages = [p.platform === "ios" ? SDK_PACKAGES.ios : SDK_PACKAGES.android, SDK_PACKAGES.reactNative, SDK_PACKAGES.flutter];
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader title={`Add First Five to your ${PLATFORM_LABELS[p.platform]}`} description="Install the SDK for the framework your app uses, then configure it with this project ID and API address." />
        <div className="space-y-5 p-5 sm:p-6">
          <Alert tone="warning" title="Setup preview">
            The First Five mobile SDKs are in pilot. Your project ID and API address are real and won't change.
          </Alert>
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-ink-muted">Project ID</dt>
              <dd className="mt-1 flex items-center gap-2">
                <code className="break-all rounded bg-canvas px-2 py-1 font-mono text-[13px]">{p.publicId}</code>
                <CopyButton text={p.publicId} />
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">API address</dt>
              <dd className="mt-1 flex items-center gap-2">
                <code className="break-all rounded bg-canvas px-2 py-1 font-mono text-[13px]">{p.snippet.apiBaseUrl}</code>
                <CopyButton text={p.snippet.apiBaseUrl} />
              </dd>
            </div>
          </dl>
          {packages.map((pkg) => (
            <div key={pkg.title}>
              <h3 className="text-sm font-semibold">{pkg.title}</h3>
              <p className="mt-1 text-sm text-ink-soft">{pkg.step}</p>
              <div className="mt-2">
                <CodeBlock code={pkg.code} label={pkg.title} />
              </div>
            </div>
          ))}
          <p className="text-sm leading-relaxed text-ink-soft">
            Set up your app's {p.platform === "ios" ? "universal link" : "App Link"}
            {p.app?.launchLinkBase ? (
              <>
                {" "}for <code className="font-mono text-[13px]">{p.app.launchLinkBase}</code>
              </>
            ) : null}{" "}
            so test links open the app. The SDK never records text fields, passwords, screenshots or device identifiers.
          </p>
        </div>
      </Card>
      <Card>
        <CardHeader title="Give the buttons you care about an identifier" description="First Five names each tapped element by the identifier your developers already use for UI tests. Untagged elements get a made-up key that can change between builds." />
        <ul className="divide-y divide-line text-sm">
          {TAGGING_GUIDE.map(([framework, source]) => (
            <li key={framework} className="flex flex-wrap justify-between gap-2 px-5 py-3 sm:px-6">
              <span className="font-medium">{framework}</span>
              <code className="font-mono text-[13px] text-ink-soft">{source}</code>
            </li>
          ))}
        </ul>
        <p className="border-t border-line px-5 py-3 text-sm text-ink-muted sm:px-6">
          Screens are reported as routes such as /checkout/payment. On iOS, call FirstFive.screen("/checkout/payment") when each screen appears.
        </p>
      </Card>
    </div>
  );
}

/** QR code of the one-time setup link, for the phone running the app, plus the pairing code fallback. */
function SetupQr({ launch }: { launch: SetupLaunchResponse }) {
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    import("qrcode")
      .then((QR) => QR.toDataURL(launch.launchUrl, { margin: 1, width: 220, color: { dark: "#142B31", light: "#FFFFFF" } }))
      .then((url) => !cancelled && setQr(url))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [launch.launchUrl]);
  return (
    <div className="flex w-full flex-wrap items-start gap-6 rounded-lg border border-line bg-canvas p-4">
      <div className="h-[220px] w-[220px] shrink-0 rounded bg-surface">{qr && <img src={qr} width={220} height={220} alt="QR code that opens setup in your app" />}</div>
      <div className="min-w-[14rem] flex-1 space-y-3 text-sm">
        <p className="leading-relaxed text-ink-soft">Scan this with the phone that has your app installed. It opens the app in setup mode.</p>
        {launch.pairingCode && (
          <div>
            <div className="text-ink-muted">If the link opens a browser instead, open the app and enter this code:</div>
            <div className="mt-2 flex items-center gap-3">
              <code className="rounded bg-surface px-3 py-2 font-mono text-2xl font-semibold tracking-[0.2em]">{launch.pairingCode}</code>
              <CopyButton text={launch.pairingCode} />
            </div>
          </div>
        )}
        <p className="text-xs text-ink-muted">The link and code work once and expire in 10 minutes.</p>
      </div>
    </div>
  );
}

/** Analytics: the supporting views (traffic sources, shopper journeys, customer feedback) under one section. */
function AnalyticsSection({ project, children }: { project: ProjectDetail; children: ReactNode }) {
  return (
    <div>
      <div className="mb-5">
        <h2 className="text-[20px] font-semibold text-ink">Analytics</h2>
        <p className="mt-1 text-sm text-ink-muted">Supporting detail behind your opportunities.</p>
      </div>
      <div className="mb-6">
        <Tabs
          tabs={[
            { to: `/app/websites/${project.id}/acquisition`, label: "Traffic sources" },
            { to: `/app/websites/${project.id}/tests`, label: "Shopper journeys" },
            { to: `/app/websites/${project.id}/feedback`, label: "Customer feedback" },
          ]}
        />
      </div>
      {children}
    </div>
  );
}
