# Landing Page and Guest Demo: Implementation Status

Status of the December 2026 repositioning: AI-powered conversion optimisation for D2C and ecommerce. Branch `feat/ecommerce-landing-guest-demo`, based on `d32ea72`. OpenSpec change: `first-five-ecommerce-conversion-optimisation`.

Positioning, brand and the capability truth table live in [`PRODUCT.md`](PRODUCT.md). The old approved reference in [`references/landing/`](references/landing/) is superseded.

## Landing page sections

| Section (in page order) | Implementation | Labels and honesty | Files |
|---|---|---|---|
| Navigation | Logo, How it works, Product, For judges, Try First Five. No login or signup buttons. Mobile menu keeps all items. | Builder sign in is in the footer | `components/layouts.tsx` |
| Hero | "Turn more visitors into paying customers." Explore First Five opens `/app`. Watch how it works opens `/judges#video` when a video link is set, otherwise `/tour`. "No sign-up needed. Try it for yourself." | "Sample store. Skin & Co. is a fictional store." | `landing/StorySections.tsx` |
| The problem | 100 visitors, 2 buy, 98 fade, with shopper concerns | "Illustrative. An example store with a 2% conversion rate." | `landing/StorySections.tsx` |
| Meet First Five | Three steps: find the problem, find a solution, see what works, with small previews | Previews say they use the fictional store; result marked "Simulated result" | `landing/StorySections.tsx` |
| From first click to purchase | Six-step journey with story controls | "Works today" (UTM, click IDs, referrers on study links, CSV import) vs "Planned" (Meta Ads, Google Ads) | `landing/StorySections.tsx` |
| Behaviour plus feedback | Split screen: Skin & Co. serum page and a First Five session timeline, in sync, with pause, step and replay | Each item marked Observed, Asked in the moment, Customer said or First Five's read; "Sample store" tag | `landing/ProductSections.tsx` |
| Recurring problems | Four quotes merge into the 142-session skin-type problem | "Sample data" | `landing/ProductSections.tsx` |
| Prioritise | Ranked opportunities from `scoreOpportunity`, expandable "why this rank" rows | "Sample data. Impact is a rating you can change. First Five doesn't invent revenue figures." | `landing/ProductSections.tsx` |
| Experiment design | Original vs improved product page, the experiment question, metrics and six steps | States that the owner makes the change and First Five doesn't edit the website | `landing/ProductSections.tsx` |
| Results | 1.8% vs 2.3% from `compareProportions`, plus inconclusive and negative examples | "Simulated. Simulated results for the fictional Skin & Co. store, not real First Five customer performance." | `landing/ProductSections.tsx` |
| Continuous improvement | Six-stage cycle | None needed | `landing/ProductSections.tsx` |
| Revenue calculator | Uses `projectRevenue`; shows relative and percentage-point change; inline validation | Disclaimer: illustrative estimate, results not guaranteed | `landing/CalculatorAndCta.tsx` |
| Final call to action | "Don't just track conversions. Optimise them." Try First Five and Take the guided tour | "No account needed." | `landing/CalculatorAndCta.tsx` |
| Footer | How it works, For judges, Guided tour, Privacy, Terms, Builder sign in | "Skin & Co. is a fictional store used for demonstration." | `components/layouts.tsx` |
| Metadata | Title, description and Open Graph tags use the new positioning | Old tagline removed | `apps/web/index.html`, `Landing.tsx` |

Every Skin & Co. figure on the page comes from `packages/shared/src/demo/skinco.ts`.

## Guest access and isolation

| Requirement | Implementation | Files / routes |
|---|---|---|
| No-login entry | Unauthenticated visitors to `/app/...` go to `/demo?next=...`, which shows "Preparing your demo store", creates a guest and returns to the same path | `pages/public/Demo.tsx`, `lib/auth.tsx`, `POST /api/demo/session` |
| Guest account | Real user row with `isGuest`, non-routable email, unset password, a `demo` grant with 0 study credits, 24-hour sliding session | `services/demo.ts`, `services/auth.ts` |
| Seeding | One transaction writes the sample project (`isSample`), study, 320 sessions, events, answers, report, findings, opportunities, experiments and channel performance | `services/demo-seed.ts` |
| Isolation | Ordinary ownership checks. Another owner's ids return not found | all workspace services |
| Reset Demo | Deletes the guest's projects and reseeds in one transaction. Same guest stays signed in | `POST /api/demo/reset`, `components/demo.tsx` |
| Demo banner | On every app screen for guests: sample-data label, Reset Demo (in-page confirm), Back to tour, Builder sign in | `components/demo.tsx`, `components/layouts.tsx` |
| Server refusals (403 `demo_mode`) | Admin, payments, access and redemption, internal routes, account edits, set-password, signup, conversion events, report publish, setup sessions, connection checks, analyze, study launch and resume | `app.ts` hook, `services/demo.ts` `guestDenied` |
| LLM spend | Guests get the dataset's hypothesis draft (labelled Demo) or the template. No provider call | `services/experiments.ts` |
| SDK traffic | The SDK refuses sample projects (`sample_project`) | `services/sdk.ts` |
| Limits | 10 creations per address per hour, 2,000 guests in total with oldest-idle purge, daily maintenance deletes expired guests | `routes/demo.ts`, `services/maintenance.ts`, config `DEMO_*` |
| Admin and metrics | Guests excluded from admin lists, overview counts and conversion events | `routes/admin.ts`, `services/admin-clients.ts`, `services/conversions.ts` |
| Real accounts | Login, signup, entitlements and payments unchanged. A signed-in builder never gets a guest workspace | `routes/demo.ts` returns 409 for signed-in builders |

## Acquisition

| Requirement | Implementation | Files / routes |
|---|---|---|
| Source capture | Study welcome page reads UTM parameters, `gclid`/`fbclid` presence and the referrer's domain. Server validates and classifies the channel. No full URL or click ID value is stored | `pages/participant/StudyWelcome.tsx`, `routes/public.ts`, `packages/shared/src/acquisition.ts` |
| Channel CSV import | All or nothing, line-numbered errors, re-import replaces a row | `POST /api/projects/:id/channel-performance`, `services/acquisition.ts` |
| Acquisition view | Channel table with numerators and denominators, session behaviour per channel, CSV import, empty state, integrations list | `pages/app/Acquisition.tsx`, `GET /api/projects/:id/acquisition` |
| Integration honesty | Study link tags and CSV import "available". Meta Ads and Google Ads "Planned, not connected" | `services/acquisition.ts` |
| Scope | Covers recruited study participants and imported numbers, not all store traffic | See `PRODUCT.md` truth table |

## Opportunities

| Requirement | Implementation | Files / routes |
|---|---|---|
| From evidence | Findings with a suggestion become opportunities on report approve or publish, or when a UX Director report is scored ready. Upsert by finding keeps owner edits | `services/opportunities.ts`, `services/reports.ts`, `services/analysis-pipeline.ts` |
| Manual add | Owner-added opportunities | `POST /api/projects/:id/opportunities` |
| Counted, not estimated | "N of M sessions" | `pages/app/Opportunities.tsx` |
| Priority | Deterministic `scoreOpportunity` (reach, impact, effort, evidence), computed on read, with "why this rank" breakdown. No currency fields | `packages/shared/src/priority.ts` |
| Lifecycle | open, planned, testing, fixed, dismissed, driven by experiments | `services/opportunities.ts`, `services/experiments.ts` |

## Experiments

| Requirement | Implementation | Files / routes |
|---|---|---|
| Design | From an opportunity, prefilled. Hypothesis labelled UX Director, Template, Owner or Demo. Primary and secondary metrics, minimum sample (default 1,000) | `services/experiments.ts`, `pages/app/Experiments.tsx` |
| Approval | Owner only, records who and when. Missing primary metric refused. Design locked once approved | `POST /api/experiments/:id/approve` |
| Handoff | Checklist and copy-ready AI coding tool prompt. States the change is made outside First Five | `pages/app/Experiments.tsx` |
| Results | Per variant visitors and conversions by form. Conversions above visitors refused | `POST /api/experiments/:id/results` |
| Outcome | `compareProportions`: rates, pp difference, relative change, 95% interval, p-value, outcome. Inconclusive below minimum sample or when the interval includes zero | `packages/shared/src/stats.ts`, `services/experiment-outcome.ts` |
| Decision and learning | Required to complete. Updates the opportunity (fixed when shipped, otherwise back to open with the learning) | `services/experiments.ts` |
| Honest results | "Waiting for results" with no counts; seeded experiments labelled Simulated | `pages/app/Experiments.tsx` |

## Judges page and guided tour

| Requirement | Status | Notes |
|---|---|---|
| `/judges` (headline, three options, video coming soon state, secondary links when configured) | In progress | Being built by another agent. The landing page, hero and footer already link to it |
| `/tour` (eight stages on the visitor's own workspace, progress, previous, next, skip, restart, Exit to app) | In progress | Being built by another agent. Hero "Watch how it works" and the final call to action link to it |
| Product demo video | Pending | Waiting for the link. Then set `VITE_DEMO_VIDEO_URL` and add the host to the CSP `frame-src` in `vercel.json` |

## Test results

| Suite | Command | Result |
|---|---|---|
| Unit | `npx vitest run --project unit` | TBD |
| Integration (real PostgreSQL) | `npx vitest run --project integration` | TBD |
| Browser: landing and responsive | `PW_CHANNEL=chrome npx playwright test tests/e2e/landing-access.spec.ts tests/e2e/responsive.spec.ts` | TBD |
| Browser: guest demo | `PW_CHANNEL=chrome npx playwright test tests/e2e/guest-demo.spec.ts` | TBD |
| Browser: guided tour | `PW_CHANNEL=chrome npx playwright test tests/e2e/tour.spec.ts` | TBD |
| Typecheck | `npm run typecheck` | TBD |
| Preview QA in a clean browser | Vercel preview | TBD |

## Operational status of integrations

| Integration | Operational? |
|---|---|
| Browser SDK (study sessions, in-task question) | Not verified in this change. Server side is built and refuses sample projects. Older docs list the SDK as pending connection |
| UX Director (Anthropic or Gemini) | Only when a provider key is configured. Guests never call it |
| PostHog | Not verified in this change. Older docs list it as not configured. The dashboard reads Postgres |
| Study link source capture and channel CSV import | Yes |
| Meta Ads direct connection | No. Planned, not connected |
| Google Ads direct connection | No. Planned, not connected |
| Store-wide traffic tracking | No. Not offered |
| Traffic splitting or deploying changes | No. Not offered. The owner does this in their own tools |
| Direct UPI payments | Yes, confirmed manually by an admin. Guests are refused |
| Pine Labs checkout | No. Dropped |
| Product demo video | No. Link pending |

## Known limitations

- **Console 401 on first visit.** A fresh visitor's first `/api/auth/me` call returns 401 and the browser logs it in the console before the demo session is created.
- **Old Render service.** It still runs older code against the shared production schema. Its Prisma client doesn't know the new `GrantSource` value `demo`, so reading a guest's grant from the Render service may fail. Guest rows also land in the shared schema.
- **In-task question wording.** The product asks "What were you expecting here?" (`apps/server/src/services/prompts.ts`, `IN_TASK_QUESTION`; label in `apps/web/src/pages/app/SessionDetail.tsx`). The landing story and the Skin & Co. dataset use "Is anything stopping you from buying?" (`packages/shared/src/demo/skinco.ts`). The demo session view shows seeded answers under the real question. To resolve.
- **Demo video link pending.** "Watch how it works" opens the tour until the link is set.
- **SDK guard is on sample projects, not guest owners.** A guest can create a new, non-sample project. Setup sessions, connection checks, launch and resume are all refused and the grant has 0 credits, but the SDK itself does not check whether the owner is a guest.
- **Opportunities before human approval.** Opportunities are also created when a UX Director report is scored ready (`services/analysis-pipeline.ts`), before a human approves or publishes it. The spec says approve or publish only.
- **Guests can't sign up from the demo.** `POST /api/auth/signup` is refused for guests. A guest who wants a real account must sign out first. Login works.
- **Experiment results by CSV.** The spec allows form or CSV. Only the form is built.
- **Results card text.** The landing Results section hardcodes the "Positive" badge text and "12,000 visitors per version" instead of reading them from the dataset. The numbers match today.
- **Guests linger up to a day.** Expired guests are deleted by the daily maintenance run, or sooner when the total cap is reached.
- **No screen-reader audit** with real assistive technology yet.
- **Privacy and Terms** are drafts pending legal review.
