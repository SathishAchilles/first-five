# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Store owner (primary, the buyer):** the founder, marketer or growth lead of an established online store. They already pay for ads, get steady traffic and have little time or people for optimisation. Too few visitors buy, and their analytics show where shoppers leave but not why. We start with Shopify stores.
- **Shopper (participant):** an invited shopper. They consent, try one task on the store, may answer one short question during the task and a few after it. They never see the store's private data.
- **Approver:** the store owner or someone they choose. They review the UX Director's draft report and approve every change before it goes live.
- **No-login visitor (including hackathon judges):** anyone who opens `/judge` or `/app` without an account. They get a private guest workspace with the fictional VELORA Skin store and use the real product without signing up.
- **Superadmin (First Five operator):** supports clients and views a client's account read-only. Guest accounts never appear in admin lists or metrics.

## Product Purpose

**Name:** First Five. **Wordmark:** firstfive. **Team:** The Builders, Hasmitha Rangaswamy (Product & Growth) and Sathish Babu (Engineering & Architecture).

**Proposition:** "Find out why shoppers don't buy. Fix what gets in their way."

First Five helps online stores understand what shoppers are looking for, find out what stops them from buying, create relevant improvements and test what works. It connects where shoppers came from, what they did, what they told us, what needs to change and whether the change worked.

It exists because a store can see where shoppers leave but not why. Knowing the drop-off step is not the same as knowing what to change. More traffic is expensive. Helping more of today's visitors buy is often the cheaper way to grow.

**Investigation before optimisation.** First Five does not assume every problem needs a new page. Each finding ends in one of four recommended outcomes:

1. **Review the ads:** the wrong shoppers are arriving.
2. **Improve the page:** shoppers can't find what they need.
3. **Review the offer:** the offer doesn't suit the shopper.
4. **Keep investigating:** the evidence isn't strong enough yet.

Making no change is also a valid decision. **The store owner approves every change before it goes live.**

Success means each loop ends with a result the owner trusts: a change that worked, a change that didn't, or an honest "not enough evidence yet".

First Five is **not**:

- just a survey tool, a dashboard, a page generator or an A/B testing tool.
- always-on store analytics or session replay. It records consented study sessions.
- an AI that edits the store or customer code. The owner makes the change.
- a promise to find every problem or to predict revenue from a fix.

## Positioning

- **Category:** shopper investigation and improvement for online stores.
- **What sets it apart:** First Five puts what shoppers did next to what they said, in the moment, on the same timeline. It then carries each problem through to a recommended action, an approved experiment and a measured result, with the evidence linked at every step.
- **Honest about the parts:** click tracking, surveys and A/B statistics are not new, and First Five never claims they are. The value is in joining them into one plain-language loop for owners without a research team.
- **Superseded positioning:** "Build with AI. Test with humans. Improve with First Five.", "Turn more of your website visitors into paying customers", "Don't just track conversions. Optimise them." and the reference in `references/landing/`. Do not use them on any surface.

## Operating Context

The loop:

1. **Understand.** See where shoppers come from (study link UTM tags and referrers, channel CSV import) and what they do (SDK event timelines).
2. **Investigate.** Ask a short question in the moment and a few after the task. The UX Director drafts findings that separate observed, reported and inferred. A human reviews before publishing.
3. **Improve.** Findings become opportunities with a recommended action. For page problems, the owner drafts an experiment and sees a proposed page preview.
4. **Test.** The owner approves, makes the change and splits traffic in their own tools, then records visitors and purchases per version. First Five computes the outcome and asks for a decision and a one-line learning.
5. **Learn and repeat.**

- **Surfaces:** landing page (`/`); judge walkthrough (`/judge`, with `/judges` and `/tour` redirecting there); guest entry (`/demo`); workspace (`/app`: Overview, Acquisition, Shopper journeys, Customer feedback, Opportunities, Experiments, Stores, Settings); participant welcome, consent, task widget and interview (`/t/:studyId`); published reports (`/r/:token`); login, privacy and terms.
- **The task widget runs inside other people's websites.** It must not hide the host's buttons or clash with the host's CSS.
- **SDKs:** browser SDK `@firstfive/sdk` (separate repo `~/ws/first-five-sdk`). React Native, Android and iOS repos also exist. The SDK contract is unchanged.
- **Hosting:** Vercel is the primary host with a Supabase Postgres schema `first_five`. The old Render service still runs older code against the same schema, so migrations must stay additive.

## Capabilities and Constraints

- **Access for the submission:** no account, email, password, payment, invite code, Shopify connection or ad credentials are needed to judge or explore. Older paid-access, invite and waitlist routes still exist in the codebase but are not part of the submission experience, and no pricing is shown.
- **Guest workspace limits:** each guest is a real but throwaway account with its own copy of VELORA. The server refuses guests for admin, payments, access, account changes, signup, report publishing, setup sessions, connection checks, analysis runs and study launch or resume. Guests can reset their workspace, and expired guests are deleted daily.
- **Terminology** (use it exactly): project, study, participant, session, finding, opportunity, recommended action, experiment, version (only for experiment variants; the original is a version too), primary metric, outcome (positive, negative or inconclusive), decision, learning, channel.
- **Metrics are deterministic.** Counts, rates, priority scores and experiment outcomes are computed by code. The LLM drafts words only.
- **Experiment outcomes are conservative.** Two-proportion test with a 95% interval. The outcome is inconclusive when either version is below its minimum sample (1,000 by default) or the interval includes zero.
- **No invented money.** Opportunities never show revenue. The landing calculator is an illustrative estimate from the visitor's own inputs and says so.
- **Privacy:** never record passwords, OTPs, raw form values, card details or full personal URLs. Acquisition keeps only the referrer's domain and whether a click ID was present.
- **English only.** There is no email service, so the UI must not promise emails.

### Capability register

Status meanings:

- **Fully functional:** works for real accounts today, end to end.
- **Partially functional:** works, with a stated limit.
- **Simulated for demonstration:** sample or seeded data, labelled as such.
- **Planned:** not built. Labelled planned wherever it appears.

| Capability | Status | What is true today |
|---|---|---|
| No-login guest workspace | Fully functional | Opening `/app` or `/judge` without a session creates a private guest workspace seeded with VELORA. Reset, expiry, rate limits and server-side refusals are in place. |
| Study sessions and event capture via the SDK | Partially functional | Consent, task widget and post-task interview. The SDK records page views, clicks, form submissions and custom events for consented sessions only. Live use with the separately published SDK was not re-verified in this release. The SDK refuses sample projects. |
| In-task question | Partially functional | Real stores: the SDK card asks "What were you expecting here?" (`IN_TASK_QUESTION` in `apps/server/src/services/prompts.ts`), at most twice per participant. The VELORA demo and the landing page show "Was there anything you couldn't find about this product?" (`CONTEXTUAL_QUESTION` in `packages/shared/src/demo/skinco.ts`). The server label follows the store: sample projects get the contextual wording, real projects the SDK wording. Changing the wording for real stores needs an SDK release. |
| AI follow-up questions and evidence reports (UX Director) | Partially functional | Drafts follow-up questions and findings that separate observed, reported and inferred, linked to sessions and quotes. AI via OpenRouter (default Google Gemini 3.8 Flash; Anthropic and Gemini direct also supported). A human approves before publishing. Guests can't run analysis; the demo shows seeded findings. |
| Acquisition from study link UTM tags and referrers | Partially functional | Records UTM tags, whether a `gclid` or `fbclid` was present and the referring domain, and classifies the channel. Covers recruited study participants, not all store traffic. |
| Channel CSV import | Fully functional | Daily visitors, orders, revenue and optional spend per channel. All or nothing, with line-numbered errors. Re-import replaces a row. |
| Meta Ads connection | Planned | Shown as "Planned, not connected". Import by CSV for now. |
| Google Ads connection | Planned | Shown as "Planned, not connected". Import by CSV for now. |
| Shopify connection | Planned | Not built. Shown as "Next" in the deck. No Shopify data is read. |
| Opportunities with recommended action | Fully functional | Created from findings when a report is approved, published or scored ready, or added by hand. Each carries a recommended action (review the ads, improve the page, review the offer, keep investigating), "N of M sessions", impact, effort, evidence strength and a deterministic priority with a "why this rank" breakdown. No revenue figures. |
| Experiment design and approval | Fully functional | From an opportunity: hypothesis labelled by source, primary metric, optional secondary metrics, minimum sample. Only the owner approves, and approval locks the design. |
| Recording experiment results | Fully functional | Visitors and purchases per version by form or pasted CSV. Purchases above visitors are refused. |
| Experiment outcome maths | Fully functional | Rates, percentage-point difference, relative change, 95% interval, p-value and outcome, computed by code. A decision and a learning are required and update the opportunity. |
| Page versions | Partially functional | The product shows proposed page previews of the VELORA product page (landing section 8, judge step 6, Experiments). It does not generate or deploy store pages. The owner makes the change. |
| Traffic splitting | Planned | Not built. The owner runs the split in their own tools or by hand. |
| Customer feedback page | Fully functional | `/app/feedback` lists in-task and post-task answers with their questions. Guests see VELORA sample answers. |
| Overview | Fully functional | `/app/overview`: the store, top open opportunities with suggested action, the experiment being tested and what shoppers said. Simulated items are labelled. |
| VELORA store, journeys, sessions, feedback, channels, opportunities | Simulated for demonstration | Fictional data from one dataset (`packages/shared/src/demo/skinco.ts`, export `VELORA`), labelled sample data. |
| Seeded experiment results | Simulated for demonstration | Headline experiment: 2.4% vs 3.0% with 1,000 visitors per version, which First Five's own maths calls inconclusive ("Keep testing. More evidence is needed."). Labelled simulated. |
| Judge walkthrough (`/judge`) | Fully functional | Eight steps on the visitor's own guest workspace using real APIs. `/judges` and `/tour` redirect here. |
| Revenue calculator (landing) | Fully functional | Illustrative estimate from the visitor's inputs, in percentage points with the relative equivalent. Not a forecast. |
| Demo video | Fully functional | Unlisted on YouTube: https://youtu.be/oRaEJBMUy5I. Linked from the landing page and judge step 8. |
| Pitch deck link | Fully functional | https://drive.google.com/file/d/1PrPIBTeHqwNQbLhTFndqNRP9vZRalO7Y/view?usp=sharing, linked from the landing page and judge step 8. |

## Brand Commitments

- **Name:** First Five. **Wordmark:** firstfive.
- **Proposition:** "Find out why shoppers don't buy. Fix what gets in their way."
- **Palette** (Tailwind tokens):
  - Obsidian `#101713` (`obsidian`): main dark and text.
  - Forest `#28523E` (`forest`): primary accent and links.
  - Mint `#91D3AC` (`growth`): fills only.
  - Ivory `#F2F0E7` (`ivory`): page background.
  - Slate `#8E9B94` (`slate`): fills only. Use `slate-ink` for text.
  - Muted coral (`coral`, fills; `coral-ink`, text): friction and uncertainty only.
- **Type:** Inter. Large clear headlines, few uppercase eyebrows.
- **Demo store:** VELORA Skin, a fictional skincare store. Featured product: Daily Barrier Moisturiser, $28 · 50 ml, drawn as the same cream tube everywhere (landing, walkthrough, app). It is always labelled a sample store and is never presented as a real customer.
- **Visuals:** drawn SVG and CSS. No stock photography. Channel marks are monochrome source labels and imply no partnership.
- **Copy stance:** plain, short, spoken English. No em dashes. No jargon such as "agentic", "orchestration" or "unlock insights". Say "You approve changes before they go live". Never say First Five reads minds, knows why every shopper leaves or changes your website for you.

## Evidence on Hand

- **Market research:** verified merchant quotes from the Shopify Community and a Baymard Institute shopper statistic, recorded in `docs/research/evidence-ledger.md` and `packages/shared/src/research.ts`. Forum posters are not First Five customers.
- **Sample data:** all VELORA data comes from one dataset used by the landing page, the judge walkthrough and the seeded workspace, labelled "Sample store", "Sample data" or "Simulated".
- **Not available yet:** real customers, testimonials, logos, case studies, press and real experiment results. Do not fabricate them. Never present test payments, guest activity or teammate activity as traction.
- **Submission story:** the deck and the founder brief of 7 December 2026.

## Product Principles

1. **Investigate before optimising.** Recommend the right kind of action, not always a new page.
2. **Deterministic numbers.** Every count, rate, score and outcome is computed by code.
3. **Separate observed, reported and inferred.** Every finding and session view labels which is which.
4. **Honest uncertainty.** Small samples are exploratory. When an experiment can't be called, say so rather than inventing a winner.
5. **The owner approves every change** before it goes live.
6. **Truthful claims.** Every public claim matches the capability register. Sample data, simulated results and planned features are labelled where they appear.
7. **Plain language, beginner-first.** No step needs research or statistics expertise.

## Accessibility & Inclusion

- WCAG AA contrast, including small text at 4.5:1. Mint, slate and coral are fills only; text uses `forest`, `slate-ink` and `coral-ink`.
- Visible focus and full keyboard navigation, including the landing tabs and judge steps.
- Respect reduced motion by showing final states without motion. Never autoplay sound.
- No horizontal scrolling from 360px wide upward.
- The participant widget must work with a keyboard and must not block or restyle the host site.
- No screen-reader audit with real assistive technology has been done yet.
