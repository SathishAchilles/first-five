# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Builder (primary, the buyer):** an AI-assisted founder, indie hacker, freelancer or new product developer. They have just shipped a flow, such as onboarding, signup or checkout, and want to know whether real people can finish it, where they struggle, what they expected and what to change next. They have no UX-research training, little time and no recruiting pipeline, and they don't want to learn enterprise analytics.
- **Secondary builder:** a product manager, agency or commerce team running the same workflow for a feature, onboarding, discovery or checkout.
- **Participant (tester):** an invited prospective or current user. They consent, attempt one task on the builder's own site and optionally explain what happened. They never see the builder's private analytics.
- **Reviewing human:** the project owner or a designated approver. They review the UX Director's draft and approve, reject or ask for a revision before anything is published.
- **Superadmin (First Five operator):** supports clients, verifies payments and integrations, and views a client's account read-only. Has no write access through view-as.

## Product Purpose

First Five is a task-based usability research and feedback-to-fix platform for people who build websites and web apps. A builder connects a website with one snippet, picks one task and its success condition, shares a test link, and sees who succeeded, where others struggled, what participants said, and what to try next.

It exists because AI tools make shipping fast, but a working product isn't necessarily a usable one. A builder can confirm a button responds; they can't confirm that a person finds it, understands it, trusts it, or finishes the task.

Success means verified studies that each produce at least one actionable, evidence-backed insight the builder judges useful. First Five is a continuing product. The hackathon it started in is history, not a constraint.

First Five is **not** an automated functional test runner, a general analytics replacement, a promise to find every UX bug, an A/B significance engine, or an AI that changes customer code.

## Positioning

Maze, PostHog and Microsoft Clarity overlap with First Five. Its defensible position against them is the combination of:

- **One-task studies.** Each study has one task, a start condition, a success condition, a deadline and optional milestones.
- **Beginner-first setup.** One reusable SDK and a project-specific snippet. No custom code and no analytics vocabulary.
- **Intended vs Observed vs Explained.** An explicit comparison of the journey the builder intended, what participants actually did, and what participants said.
- **Evidence-linked fixes.** The in-house UX Director (which replaced AgenticOrg) drafts findings and copy-ready experiments, each traced to events and quotes. A human approves before anything is published.

Click tracking and AI research are not new, and First Five never claims they are.

## Operating Context

The core loop:
1. Create a project and install the snippet (with an install prompt for AI code assistants).
2. Verify with a setup walk. These walks are excluded from study totals.
3. Build the study: page, goal type, target, time limit, milestones.
4. Invite participants.
5. Each participant consents, launches cross-domain onto the builder's site, sees a task widget ("I'm stuck", "Finish test") and answers a post-task interview.
6. The builder reads the dashboard: counts, conversion, timing, routes, and completed and dropped sessions.
7. The UX Director drafts a report, and the human reviews and approves it.

- **Surfaces:** the public landing page and access flows (`/`, `/access`, `/waitlist`, `/redeem`, `/checkout`, `/payment/status`, `/privacy`, `/terms`); the builder workspace (`/app`); the participant invitation, consent, task widget and interview; the superadmin area (`/app/admin`).
- **The task widget runs inside other people's websites.** It must not obscure the host's CTAs or clash with the host's CSS.
- **SDKs:** a browser SDK (`@firstfive/sdk`, published separately, repo `~/ws/first-five-sdk`). React Native, Android and iOS SDK repos also exist alongside it.
- **Hosting:** moving from Render to Vercel with a dedicated Supabase project (schema `first_five`). PostHog Cloud stores events on the server side, and the dashboard reads Postgres.

## Capabilities and Constraints

- **Access model:**
  - One study for **₹99**, paid by direct UPI and confirmed manually by an admin. Pine Labs hosted checkout was dropped.
  - Invitation codes give judges and pilot users the same study-credit entitlement without payment.
  - The waitlist captures leads only. It never grants access or counts as an active user.
  - A credit is consumed atomically when a study is first launched. Accounts without a grant can't use the workspace.
- **Terminology** (use it exactly): project, setup walk, study, participant, task attempt / First Five session (not a browser or PostHog session), finalized, completed / dropped / invalid, drop (a task not finished, not churn), feedback, finding.
- **Metrics are deterministic.** The LLM never computes counts or redefines metrics.
- **Privacy:** never record passwords, OTPs, raw form values, card details or full personal URLs. The SDK records only consented study behavior and setup discovery; it is not always-on tracking.
- **English only.** There is no email service, so the UI must not promise emails or password resets by email.
- **Privacy and Terms pages** are drafts marked "pending legal review".
- **Open:** whether ₹99 is the right price (unvalidated).

## Brand Commitments

- **Name:** First Five.
- **Tagline:** "Build with AI. Test with humans. Improve with First Five."
- **Approved landing reference:** `references/landing/` (`firstfive_landing_above_fold.png` is the approved hero). The current landing copy and CTA labels were approved.
- **Copy stance:** say "Understand where participants struggled and what they reported." Never say "AI knows why users churn."

## Evidence on Hand

- **Sample report and landing demo data:** illustrative only, always labelled "Sample data", "Illustrative" or "Illustrative example. All data and quotations are fictional."
- **Not available yet:** real testimonials, customer logos, case studies, press and published benchmarks. Do not fabricate any of them, and never present test (UAT/sandbox) payments or teammate activity as traction.
- **Product spec:** `docs/First_Five_PRD_v1_1.md`. Parts of it are superseded: AgenticOrg became the in-house UX Director, Pine Labs checkout became direct UPI, and Render is becoming Vercel.

## Product Principles

1. **One flow at a time.** Every surface serves a single task study end to end. Never offer an all-purpose analytics view.
2. **Separate fact, statement and inference.** Every finding labels what was observed, what was reported and what is hypothesis.
3. **Honest uncertainty.** If feedback is missing, the reason is shown as unavailable. Five participants are exploratory, not representative. When a finding is inconclusive, say so rather than invent a cause.
4. **A human approves before anything consequential.** The agent drafts; an authorized person approves before anything is published or sent.
5. **Beginner-first.** No step should need research or analytics expertise. Plain-language labels win over industry jargon.

## Accessibility & Inclusion

- WCAG AA contrast, including small text at 4.5:1 or better.
- Visible focus, full keyboard navigation and respect for reduced motion.
- The participant widget must work with a keyboard and assistive technology, and must not block or restyle the host site.
- No screen-reader audit with real assistive technology has been done yet.
