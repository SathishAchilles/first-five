# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Store owner (primary, the buyer):** a founder, marketer or growth lead at a D2C or ecommerce brand. They already pay to bring visitors to their store through ads, search and social. Too few of those visitors buy, and their analytics show where people leave but not why. They have little time and no research or experimentation team.
- **Secondary builder:** a product manager, agency or freelancer running the same workflow for a client's store, or a builder of any website who wants to know why a flow fails.
- **Participant (shopper):** an invited shopper or prospective customer. They consent, try one task on the store and may answer a short question during the task and a few after it. They never see the store's private data.
- **Reviewing human:** the project owner or a chosen approver. They review the UX Director's draft report and approve experiments before anything is published or acted on.
- **No-login visitor (including hackathon judges):** anyone who opens the app without an account. They get a private guest workspace with the fictional Skin & Co. store and can use the real product without signing up.
- **Superadmin (First Five operator):** supports clients, verifies payments and integrations, and views a client's account read-only. Has no write access through view-as. Guest accounts never appear in admin lists or metrics.

## Product Purpose

First Five is AI-powered conversion optimisation for D2C and ecommerce.

**Value proposition:** Turn more of your website visitors into paying customers.

**Promise:** Find problems, decide what to fix, test improvements and measure what works.

**Tagline:** "Don't just track conversions. Optimise them."

A store owner runs short studies where real shoppers try a task on the store. First Five records what they do and asks what is stopping them. The UX Director finds the problems that keep coming up. First Five ranks them as opportunities, helps the owner design and approve an experiment, and works out the result from the counts the owner records. The learning is kept, and the loop starts again.

It exists because a store can see where shoppers leave but not why. Knowing the drop-off step is not the same as knowing what to change. More traffic is expensive. Converting more of the visitors you already have is often the cheaper way to grow.

Success means each loop ends with a measured result the owner trusts: a change that worked, a change that didn't, or an honest "not enough data yet".

First Five is **not**:

- an always-on store analytics or session replay tool. It records consented study sessions, not every store visitor.
- an experimentation platform that splits traffic or deploys changes. First Five computes a conservative two-proportion outcome from counts the builder records. It does not split traffic or deploy changes.
- an AI that changes customer code or edits the store.
- a promise to find every problem, or to predict revenue for a fix.

## Positioning

- **Category:** AI-powered conversion optimisation for ecommerce.
- **What sets it apart:** First Five puts what shoppers do next to what they say, in the moment, on the same timeline. It then carries each problem through to a ranked fix, an approved experiment and a measured result, with the evidence linked at every step.
- **Honest about the parts:** click tracking, surveys and A/B statistics are not new, and First Five never claims they are. The value is in joining them into one plain-language loop for owners without a research team.
- **Superseded positioning:** the earlier positioning ("Build with AI. Test with humans. Improve with First Five.", one-task usability studies for AI-assisted builders) and the approved landing reference in `references/landing/` were superseded by the December 2026 repositioning. Do not use the old tagline on any surface.

## Operating Context

The loop:

1. **Find problems.** Create a project, install the snippet and build a study (page, goal, time limit, milestones). Share the study link, tagged with UTM parameters if you like. Shoppers consent, try the task, may answer a question during the task, and answer a short interview after it.
2. **See where they come from.** Each session records its acquisition source from the study link. The owner can import channel performance (visitors, orders, revenue, spend) as a CSV.
3. **Decide what to fix.** The UX Director drafts a report and a human reviews it before it is published. Findings with a suggestion become opportunities, ranked by a deterministic priority score. Today this happens when a human approves or publishes the report, and also when a UX Director report is scored ready, before human review. Opportunities are suggestions only; nothing acts on them until an owner approves an experiment.
4. **Test improvements.** From an opportunity, the owner drafts a hypothesis, picks a primary metric and approves the experiment. They make the change in their own store tools and split traffic there or by hand.
5. **Measure what works.** The owner records visitors and conversions per variant. First Five works out the outcome and asks for a decision and a one-line learning, which updates the opportunity.

- **Surfaces:** the public landing page (`/`); the judges page (`/judges`) and guided tour (`/tour`), both in progress; the demo entry (`/demo`); access flows (`/access`, `/waitlist`, `/redeem`, `/checkout`, `/payment/status`, `/privacy`, `/terms`); the builder workspace (`/app`), with acquisition, opportunities and experiments per project; the participant welcome, consent, task widget and interview; the superadmin area (`/app/admin`).
- **The task widget runs inside other people's websites.** It must not hide the host's buttons or clash with the host's CSS.
- **SDKs:** a browser SDK (`@firstfive/sdk`, published separately, repo `~/ws/first-five-sdk`). React Native, Android and iOS SDK repos also exist. The SDK contract is unchanged by the repositioning.
- **Hosting:** Vercel is the primary host, with a dedicated Supabase Postgres (schema `first_five`, previews use `first_five_preview`). The old Render service still runs older code against the same production schema, so every migration must stay additive.

## Capabilities and Constraints

- **Access model:**
  - One study for **₹99**, paid by direct UPI and confirmed by an admin. Pine Labs hosted checkout was dropped.
  - Invitation codes give pilot users and judges the same study credits without payment.
  - The waitlist captures leads only. It never grants access or counts as an active user.
  - A credit is used up when a study is first launched. Accounts without a grant can't use the workspace.
  - No-login guests get a `demo` grant with 0 study credits. It opens the sample workspace and nothing else.
- **Guest workspace limits:** each guest is a real but throwaway account that owns its own copy of Skin & Co. Guests are refused, on the server, for admin, payments, access and redemption, internal routes, account and password changes, signup, conversion tracking events, report publishing, setup sessions, connection checks, analysis runs, and study launch or resume. A guest workspace expires after 24 hours idle. Creation is limited to 10 per address per hour and 2,000 guests in total. Reset Demo restores the seeded state.
- **Terminology** (use it exactly): project, setup walk, study, participant, task attempt / First Five session (not a browser or PostHog session), finalized, completed / dropped / invalid, drop (a task not finished, not churn), feedback, finding, opportunity, experiment, variant (the original is a variant too), primary metric, outcome (positive / negative / inconclusive), decision, learning, channel, demo workspace (a guest's copy of the sample store).
- **Metrics are deterministic.** Counts, rates, priority scores and experiment outcomes are computed by code from stored counts. The LLM never computes counts, outcomes or scores, and never redefines a metric.
- **Experiment outcomes are conservative.** First Five uses a two-proportion test with a 95% interval. The outcome is inconclusive whenever either variant is below its minimum sample (1,000 by default) or the interval includes zero.
- **No invented money.** Opportunities never show revenue or rupee impact. The revenue calculator on the landing page is an illustrative estimate from the visitor's own inputs, and says so.
- **Privacy:** never record passwords, OTPs, raw form values, card details or full personal URLs. Acquisition capture keeps only the referrer's domain and whether a click ID was present, never the click ID value or the full referrer. The SDK records only consented study behaviour and setup discovery. It is not always-on tracking.
- **English only.** There is no email service, so the UI must not promise emails or password resets by email.
- **Privacy and Terms pages** are drafts marked "pending legal review".
- **Open:** whether ₹99 is the right price (unvalidated).

### Capability truth table

Status meanings:

- **Fully functional:** works for real accounts today, end to end.
- **Partially functional:** works, with a stated limit.
- **Simulated for demonstration:** sample or seeded data, labelled as such.
- **Planned:** not built. Must be labelled planned wherever it appears.

| Capability | Status | What is true today |
|---|---|---|
| Study sessions (consent, task widget, post-task interview) | Fully functional | Shoppers try one task on the store. The SDK records page views, clicks, form submissions and custom events for consented sessions only. Live end to end use with the separately published SDK was not re-verified in this change. |
| In-task question | Fully functional | The SDK card asks "What were you expecting here?" when a participant leaves the intended path or seems stuck, at most twice per participant. |
| In-task question wording on the landing page and in the sample data | Known mismatch, to resolve | The landing story and the Skin & Co. dataset show "Is anything stopping you from buying?" as an illustrative script (`packages/shared/src/demo/skinco.ts`). The product asks "What were you expecting here?" (`apps/server/src/services/prompts.ts`, `IN_TASK_QUESTION`). The demo session view labels seeded answers with the real question, so the two disagree. |
| UX Director findings | Partially functional | Drafts findings that separate observed, said and inferred, linked to sessions and quotes. Needs an Anthropic or Gemini key on the server. A human approves before publishing. Guests can't run analysis; the demo shows seeded findings. |
| Patterns across sessions (recurring problems) | Fully functional | Findings group supporting sessions and quotes, with a counted number of affected sessions. First Five stores event timelines, not video recordings or session replay. |
| Acquisition source capture | Partially functional | When a participant opens a study link, First Five records UTM parameters, whether a `gclid` or `fbclid` was present and the referring domain, and classifies the channel. This covers recruited study participants, not all store traffic. |
| Channel performance CSV import | Fully functional | Visitors, orders, revenue and optional spend per day and channel. All or nothing, with line-numbered errors. Re-import replaces a row. |
| Acquisition view | Fully functional | Compares channels on imported traffic and conversion and on study-session behaviour. Every rate shows its numerator and denominator. |
| Meta Ads direct connection | Planned | Not built. Shown as "Planned, not connected". Import by CSV for now. |
| Google Ads direct connection | Planned | Not built. Shown as "Planned, not connected". Import by CSV for now. |
| Always-on store traffic tracking | Not offered | Out of scope. The SDK records only consented study sessions. |
| Opportunities | Fully functional | Created from findings that have a suggestion when a report is approved or published, or when a UX Director report is scored ready. Can also be added by hand. Show "N of M sessions", impact, effort, evidence strength and a deterministic priority with a "why this rank" breakdown. No revenue figures. |
| Experiment design and approval | Fully functional | Created from an opportunity with an editable hypothesis labelled by source (UX Director, Template, Owner or Demo), a primary metric, optional secondary metrics and a minimum sample. Only the owner approves. Approved and running experiments lock their design. |
| Experiment handoff | Fully functional | On approval, a checklist and a copy-ready prompt for an AI coding tool. The screen says the change is made outside First Five. |
| Experiment execution (traffic split, deploying the change) | Not offered | Manual or external. The owner makes the change and splits traffic in their own tools or by hand. |
| Recording experiment results | Partially functional | Per variant visitors and conversions by form, with conversions never above visitors. CSV entry for results is not built yet. |
| Experiment outcome | Fully functional | Rates, percentage-point difference, relative change, 95% interval, p-value and a positive, negative or inconclusive outcome, computed by code. A decision and a one-line learning are required to complete, and they update the opportunity. |
| Automatic deployment of changes | Not offered | First Five never edits a store or customer code. |
| No-login guest demo workspace | Fully functional | Opening `/app` without a session creates a private guest workspace seeded with Skin & Co. Includes a demo banner, Reset Demo, expiry, rate limits and server-side refusals. |
| Skin & Co. store, sessions, feedback, channels, problems, opportunities | Simulated for demonstration | Fictional data from one shared dataset, always labelled sample data. |
| Seeded experiment results (positive, inconclusive, negative) | Simulated for demonstration | Counts are fictional. The outcomes shown are what First Five's own calculation returns for those counts. Labelled simulated. |
| Revenue calculator (landing page) | Fully functional | Illustrative estimate from the visitor's inputs, with relative and percentage-point change and a disclaimer. Not a forecast. |
| Guided tour (`/tour`) | Fully functional | Eight stages on the visitor's own demo store, using the real screens and APIs. |
| Judges page (`/judges`) | Fully functional | Product video, guided tour and real app options. |
| Product demo video | Fully functional | Unlisted on YouTube (https://youtu.be/oRaEJBMUy5I), embedded on /judges. |

## Brand Commitments

- **Name:** First Five.
- **Tagline:** "Don't just track conversions. Optimise them."
- **Superseded:** the old tagline "Build with AI. Test with humans. Improve with First Five." and the approved landing reference in `references/landing/`. Neither applies to new work.
- **Palette:**
  - Forest `#102F25`: main dark, final call to action background.
  - Growth `#438369`: fills and large accents only. For green text use `#2F6B53`.
  - Ivory `#F6F4EF`: page background.
  - Sage `#B7C8BE`: borders and quiet fills.
  - Amber `#D69A64`: fills and large accents only. For amber text use `#8A5A2B`.
- **Visuals:** drawn SVG illustrations. No stock photography. Channel marks (Meta, Google Ads, Instagram) are monochrome source labels only and imply no partnership.
- **Demo business:** Skin & Co. is a fictional premium skincare store. Every surface that shows it labels it as sample data, its feedback as fictional, and its experiment results as simulated. It is never presented as a real customer.
- **Copy stance:** plain, short, spoken English. No em dashes. Say "see what shoppers do and hear what stops them". Never say First Five reads minds, knows why every shopper leaves, or changes your website for you.

## Evidence on Hand

- **Sample data:** all Skin & Co. data comes from one shared dataset (`packages/shared/src/demo/skinco.ts`) used by the landing page, the guided tour and the seeded demo workspace. It is always labelled "Sample store", "Sample data", "Illustrative" or "Simulated".
- **Not available yet:** real customers, testimonials, logos, case studies, press, published benchmarks and real experiment results. Do not fabricate any of them. Never present test (UAT or sandbox) payments, guest activity or teammate activity as traction.
- **Product spec:** `docs/First_Five_PRD_v1_1.md` describes the earlier usability-study product. The OpenSpec change `first-five-ecommerce-conversion-optimisation` describes the repositioning and the new capabilities.

## Product Principles

1. **Deterministic numbers.** Every count, rate, score and outcome is computed by code from stored data. The LLM drafts words. It never computes counts or outcomes.
2. **Separate observed, said and inferred.** Every finding and session view labels what the shopper did, what they told us and what is interpretation.
3. **Honest uncertainty.** If feedback is missing, say so. Small samples are exploratory, not representative. When an experiment can't be called, say "inconclusive" or "not enough visitors yet" rather than inventing a winner.
4. **A human approves before anything consequential.** The UX Director drafts; an authorized person approves before a report is published or an experiment is run.
5. **No AI that changes customer code.** First Five plans and measures. The owner makes the change.
6. **Truthful claims.** Every public claim matches the capability truth table. Sample data, fictional feedback, simulated results and planned features are labelled where they appear.
7. **Plain language, beginner-first.** No step needs research, analytics or statistics expertise. Plain labels win over jargon.

## Accessibility & Inclusion

- WCAG AA contrast, including small text at 4.5:1 or better. Base growth and amber are fills only; text uses `#2F6B53` and `#8A5A2B`.
- Visible focus and full keyboard navigation. Every animated demonstration has pause, step and replay controls.
- Respect reduced motion by showing final states without motion. Never autoplay sound.
- No horizontal scrolling from 360px wide upward.
- The participant widget must work with a keyboard and assistive technology, and must not block or restyle the host site.
- No screen-reader audit with real assistive technology has been done yet.
