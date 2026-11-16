import { APP_ID_PATTERN, CUSTOM_SCHEME_PATTERN, type ProjectDetail, type ProjectPlatform } from "@firstfive/shared";
import { useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Alert, Button, Card, Field, Input, PageHeader, Textarea } from "../../components/ui";
import { errorMessage, fieldErrors, post } from "../../lib/api";
import { useAuth } from "../../lib/auth";
import { PLATFORM_LABELS } from "../../lib/platform";

const isHttps = (value: string) => {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
};

/** Same rules the server applies (design D12), checked as the builder types. */
function validateApp(a: { appId: string; launchLinkBase: string; customScheme: string; installUrl: string }) {
  const errors: Record<string, string> = {};
  if (a.appId && !APP_ID_PATTERN.test(a.appId.trim())) errors.appId = "Use the reverse-domain form, such as com.acme.shop";
  if (a.launchLinkBase && !isHttps(a.launchLinkBase.trim())) errors.launchLinkBase = "Use a secure https:// link";
  if (a.customScheme && !CUSTOM_SCHEME_PATTERN.test(a.customScheme.trim())) errors.customScheme = "Use 2–32 lowercase letters, digits, +, . or -, starting with a letter";
  if (a.installUrl && !isHttps(a.installUrl.trim())) errors.installUrl = "Use a secure https:// link";
  return errors;
}

export function NewWebsitePage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { refresh } = useAuth();
  const [platform, setPlatform] = useState<ProjectPlatform>("web");
  const [name, setName] = useState("");
  const [websiteUrl, setUrl] = useState("");
  const [description, setDescription] = useState("");
  const [app, setApp] = useState({ appId: "", launchLinkBase: "", customScheme: "", installInstructions: "", installUrl: "" });
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const isApp = platform !== "web";
  const inline = isApp ? validateApp(app) : {};
  const fieldError = (key: string) => inline[key] ?? fields[key] ?? fields[`app.${key}`];
  const setAppField = (key: keyof typeof app) => (value: string) => setApp((a) => ({ ...a, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (Object.keys(inline).length) return;
    setLoading(true);
    setError(null);
    setFields({});
    try {
      const body = isApp
        ? {
            name,
            platform,
            description: description || undefined,
            app: {
              appId: app.appId,
              launchLinkBase: app.launchLinkBase || undefined,
              customScheme: app.customScheme || undefined,
              installInstructions: app.installInstructions || undefined,
              installUrl: app.installUrl || undefined,
            },
          }
        : { name, websiteUrl, description: description || undefined };
      const project = await post<ProjectDetail>("/api/projects", body);
      await Promise.all([qc.invalidateQueries({ queryKey: ["projects"] }), refresh()]);
      navigate(`/app/websites/${project.id}`);
    } catch (err) {
      setError({ message: errorMessage(err), code: (err as { code?: string }).code });
      setFields(fieldErrors(err));
    } finally {
      setLoading(false);
    }
  };

  const idLabel = platform === "ios" ? "Bundle ID" : "Application ID";
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader
        eyebrow={<Link to="/app/websites" className="hover:text-ink">← Websites & apps</Link>}
        title={isApp ? "Which app do you want to test?" : "Which website do you want to test?"}
        description={isApp ? "You'll add the First Five SDK to it next." : "You'll add a small piece of code to it next."}
      />
      <Card className="p-6">
        <form onSubmit={submit} className="space-y-5" noValidate>
          {error && (
            <Alert tone="danger" action={error.code === "entitlement_limit" ? <Link to="/app/settings" className="font-medium underline">Settings</Link> : undefined}>
              {error.message}
            </Alert>
          )}
          <fieldset>
            <legend className="mb-2 text-sm font-medium">What are you testing?</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {(Object.keys(PLATFORM_LABELS) as ProjectPlatform[]).map((p) => (
                <label
                  key={p}
                  className={clsx(
                    "flex cursor-pointer items-center gap-3 rounded-lg border px-4 py-3 text-sm transition-colors focus-within:ring-2 focus-within:ring-accent",
                    platform === p ? "border-accent bg-accent-soft/60" : "border-line hover:bg-canvas",
                  )}
                >
                  <input type="radio" name="platform" value={p} checked={platform === p} onChange={() => setPlatform(p)} className="h-4 w-4 accent-accent" />
                  {PLATFORM_LABELS[p]}
                </label>
              ))}
            </div>
          </fieldset>
          <Field label={isApp ? "App name" : "Website name"} hint="A name you'll recognize, like “Acme Notes”." error={fields.name}>
            {(p) => <Input {...p} required maxLength={80} value={name} onChange={(e) => setName(e.target.value)} />}
          </Field>
          {isApp ? (
            <>
              <Field label={idLabel} hint={`Your app's ${idLabel.toLowerCase()}, e.g. com.acme.shop`} error={fieldError("appId")}>
                {(p) => <Input {...p} required autoCapitalize="off" spellCheck={false} placeholder="com.acme.shop" value={app.appId} onChange={(e) => setAppField("appId")(e.target.value)} />}
              </Field>
              <Field
                label="Launch link"
                hint={`The ${platform === "ios" ? "universal link" : "App Link"} address that opens your app, e.g. https://acme.example/ff`}
                error={fieldError("launchLinkBase")}
              >
                {(p) => <Input {...p} type="url" inputMode="url" placeholder="https://" value={app.launchLinkBase} onChange={(e) => setAppField("launchLinkBase")(e.target.value)} />}
              </Field>
              <Field label="Custom scheme" optional hint="Only if your app has no launch link, e.g. acmeshop (for acmeshop://)." error={fieldError("customScheme")}>
                {(p) => <Input {...p} autoCapitalize="off" spellCheck={false} placeholder="acmeshop" value={app.customScheme} onChange={(e) => setAppField("customScheme")(e.target.value)} />}
              </Field>
              <Field label="Install instructions for participants" optional hint="For example, how to join your TestFlight or internal testing track." error={fieldError("installInstructions")}>
                {(p) => <Textarea {...p} rows={3} maxLength={500} value={app.installInstructions} onChange={(e) => setAppField("installInstructions")(e.target.value)} />}
              </Field>
              <Field label="Install link" optional hint="A TestFlight, internal testing or APK download link." error={fieldError("installUrl")}>
                {(p) => <Input {...p} type="url" inputMode="url" placeholder="https://" value={app.installUrl} onChange={(e) => setAppField("installUrl")(e.target.value)} />}
              </Field>
            </>
          ) : (
            <Field label="Website address" hint="The public address people visit, e.g. https://acme.app" error={fields.websiteUrl}>
              {(p) => <Input {...p} type="url" inputMode="url" required placeholder="https://" value={websiteUrl} onChange={(e) => setUrl(e.target.value)} />}
            </Field>
          )}
          <Field label="Short description" optional error={fields.description}>
            {(p) => <Textarea {...p} rows={3} maxLength={280} value={description} onChange={(e) => setDescription(e.target.value)} />}
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => navigate("/app/websites")}>
              Cancel
            </Button>
            <Button type="submit" loading={loading}>
              Continue
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
