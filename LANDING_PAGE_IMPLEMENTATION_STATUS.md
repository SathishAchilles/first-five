# Landing Page, Judge Walkthrough and Workspace: Implementation Status

Status of the VELORA submission release, 7 December 2026. Positioning, brand and the capability register live in [`PRODUCT.md`](PRODUCT.md). The submission story follows the founder brief and the deck. All sample data comes from `packages/shared/src/demo/skinco.ts` (export `VELORA`; `SKIN_AND_CO` is a legacy alias). Research quotes and the shopper statistic come from `packages/shared/src/research.ts`, verified in [`docs/research/evidence-ledger.md`](docs/research/evidence-ledger.md).

**Deployed:** commit `b8377f0` at https://first-five-taupe.vercel.app on 7 Dec 2026. The old Render service was not redeployed and still runs older code.

## Routes

| Route | What it is | Notes |
|---|---|---|
| `/` | Landing page, sections 1 to 13 | `pages/public/Landing.tsx`, `pages/public/landing/*.tsx` |
| `/judge` | "For judges" guided walkthrough, 8 steps | `pages/public/Judge.tsx`, `pages/public/judge/*`. Creates a guest workspace with `POST /api/demo/session` if needed |
| `/judges`, `/tour` | Redirect to `/judge` | `JudgeRedirect` in `App.tsx` |
| `/demo` | Guest entry, then returns to `next` | `pages/public/Demo.tsx` |
| `/app` | Redirects to `/app/overview` | |
| `/app/overview` | Overview | `pages/app/Overview.tsx` |
| `/app/acquisition` | Acquisition | `pages/app/Acquisition.tsx` |
| `/app/journeys` | Shopper journeys (redirects to the sample study's sessions) | `ShopperJourneysRedirect`, `pages/app/TestParticipants.tsx`, `SessionDetail.tsx` |
| `/app/feedback` | Customer feedback | `pages/app/CustomerFeedback.tsx` |
| `/app/opportunities` | Opportunities | `pages/app/Opportunities.tsx` |
| `/app/experiments` | Experiments | `pages/app/Experiments.tsx` |
| `/app/websites`, `/app/settings` | Stores and settings | Hidden from the guest sidebar |
| `/app/tests/...`, `/app/reports/...` | Studies, sessions, findings, reports | Existing study screens |

## Landing page sections

| # | Section | Status | File |
|---|---|---|---|
| 1 | Nav (firstfive, How it works, Product, For judges, Explore First Five) and hero "Find out why shoppers don't buy. / Fix what gets in their way." with channels flowing into the VELORA product page | Done | `landing/Hero.tsx`, `components/layouts.tsx` |
| 2 | "Getting visitors is hard enough. Figuring out why they don't buy shouldn't be." One large merchant quote, two shorter ones, Baymard 42% statistic, all with source links | Done | `landing/Story.tsx` (`Problem`) |
| 3 | "Three shoppers. Same store. Different reasons for leaving." Instagram, Google and Creator referral tabs | Done | `landing/Story.tsx` (`Journeys`) |
| 4 | "You have the data. But what should you change?" Four tool types converging on one decision | Done | `landing/Story.tsx` (`Scattered`) |
| 5 | "One system to understand, improve and test." Four steps with "Learn and repeat" loop | Done | `landing/Story.tsx` (`OneSystem`) |
| 6 | "Don't guess what shoppers need. Find out." Sensitive-skin shopper, contextual question, fragrance-free answer, supporting pattern | Done | `landing/Evidence.tsx` |
| 7 | "Not every problem needs a new website." Four findings mapped to four actions | Done | `landing/Evidence.tsx` |
| 8 | "Different shoppers. More relevant shopping experiences." Same product page transforming, labelled proposed | Done | `landing/Transform.tsx` |
| 9 | "A better-looking page doesn't always mean better results." 2.4% vs 3.0%, 1,000 per version, "Keep testing", labelled simulated | Done | `landing/Transform.tsx` |
| 10 | "What could a small improvement mean for your store?" Calculator in percentage points with relative equivalent and optional margin | Done | `landing/Closing.tsx` |
| 11 | "Everything you need to keep improving your store." Links into workspace pages that exist | Done | `landing/Closing.tsx` |
| 12 | "Explore First Five for yourself." Start guided walkthrough, Explore the product, pitch deck and video links | Done | `landing/Closing.tsx` |
| 13 | "Understand your shoppers. / Make shopping better." Final CTA and footer with The Builders | Done | `landing/Closing.tsx`, `components/layouts.tsx` |

## Judge walkthrough steps (`/judge`)

| # | Step | Status | What the judge does |
|---|---|---|---|
| 1 | Meet VELORA | Done | Picks a question the owner can't answer yet |
| 2 | Where shoppers come from | Done | Switches between three shoppers and their sources. No ad account access is implied |
| 3 | What shoppers do | Done | Selects behaviour events; struggles are marked |
| 4 | What shoppers tell us | Done | Shows the contextual question on the page and answers it |
| 5 | Find the problem | Done | Picks a finding and sees the recommended action |
| 6 | Improve the shopping experience | Done | Compares original and proposed page, creates and approves the experiment through the real API |
| 7 | Test and review | Done | Reads simulated results and chooses what to do next |
| 8 | Explore First Five | Done | Opens the product, the deck or the video, or restarts |

Navigation: Previous, Continue, Restart, step progress and Explore the product. Steps can be revisited, and direct access and refresh work.

## Workspace pages

| Page | Status | Notes |
|---|---|---|
| Overview | Done | Store, top opportunities with suggested action, experiment being tested (Simulated tag), what shoppers said |
| Acquisition | Done | Channel table with numerators and denominators, behaviour by channel, CSV import, data sources (study link tags and CSV available; Meta Ads and Google Ads "Planned, not connected") |
| Shopper journeys | Done | Redirects to the sample study's session list and timelines |
| Customer feedback | Done | Answers with their questions, empty state for new projects |
| Opportunities | Done | Recommended action, "N of M sessions", priority with "why this rank" |
| Experiments | Done | Design, approval, proposed change, results by form or CSV, outcome, decision and learning |
| Tests and sessions | Done | Existing study screens; demo session view labels the question with the store's wording |

## Before and after defect register

| Route | Problem observed | Root cause | Priority | Correction | Test | Result | Remaining limitation |
|---|---|---|---|---|---|---|---|
| All public routes | Wrong naming: "SaaS Judge", version labels and dev wording on customer-facing screens | Labels carried over from earlier builds | High | Renamed to First Five, For judges, Guided walkthrough, Explore the product (commit "Rebuild the landing page, judge walkthrough and workspace around VELORA") | Browser specs check nav and headings | Fixed | "Version" kept only for experiment variants |
| `/` | Missing approved copy | Landing built for the earlier "conversion optimisation" positioning | High | Landing rebuilt with the brief's exact copy for sections 1 to 13; hero fitted on one line | Landing browser spec | Fixed | |
| `/` section 2 | No real evidence; illustrative numbers only | No verified research existed | High | Added verified Shopify Community quotes and Baymard statistic with source links (commit "Add verified merchant and shopper research for the landing page"); Baymard dated by page update | Landing browser spec (no dedicated unit test on the research data) | Fixed | Forum posters are not customers; Baymard figures change over time |
| `/`, `/judge`, `/app` | Inconsistent navigation between landing, judge and app | Separate layouts built at different times | High | Shared nav with For judges and Explore First Five; judge has step progress and a route to the product | Browser specs on nav links | Fixed | |
| `/`, `/judge` | Unfinished look | Earlier palette and generic card layouts | Medium | Submission palette (obsidian, forest, mint, ivory, slate, coral), editorial layout, one drawn VELORA product (commit "Switch the sample store to VELORA and the brand to the submission palette") | Browser run on local production build | Fixed | Pending production QA screenshots |
| `/judge` | Judge route at `/judge` missing; only `/judges` and `/tour` existed | Route named differently from the brief | High | Added `/judge`; `/judges` and `/tour` redirect to it | `tests/e2e/judge.spec.ts`, `responsive.spec.ts` | Fixed | |
| `/`, `/judge`, `/app` | Old Skin & Co. data instead of the deck's VELORA | Dataset predates the deck | High | Dataset switched to VELORA Skin, Daily Barrier Moisturiser; seed, landing and walkthrough read one source | Unit and integration tests on the dataset and seed | Fixed | Export still has the `SKIN_AND_CO` alias and the file name `skinco.ts` |
| `/`, `/app` | Rupee prices instead of $28 | Dataset and calculator used rupees | High | Prices and calculator in dollars ($28 · 50 ml) | Unit tests on dataset and calculator | Fixed | |
| All | Tests out of date with the new product | Tests written for the old landing and dataset | High | Unit, integration and browser suites updated | Full suites | 151 unit, 180 integration, 26 browser passed | Browser run was on a local production build |
| `/app` session view | In-task question wording differed between demo and SDK | SDK asks "What were you expecting here?"; demo uses the contextual question | Medium | Server label follows the store (`prompts.ts`): sample projects show "Was there anything you couldn't find about this product?" | `tests/integration/workspace.test.ts`, `tests/e2e/judge.spec.ts` | Fixed for the demo | Real stores keep the SDK wording until an SDK release |

## Production QA

To be completed by the coordinator on https://first-five-taupe.vercel.app.

| Check | Result |
|---|---|
| Fresh visitor, `/`, all sections at 1440, 1280, 768 and 390 px | Pending |
| `/judge` steps 1 to 8, refresh and direct access | Pending |
| `/judges` and `/tour` redirect | Pending |
| `/app` pages for a guest, reset | Pending |
| Console errors and broken links | Pending |
| Keyboard and reduced motion | Pending |
| Deck and video links | Pending |

## Test results

| Suite | Command | Result |
|---|---|---|
| Typecheck | `npm run typecheck` | Clean |
| Unit | `npx vitest run --project unit` | 151 passed |
| Integration (real PostgreSQL) | `npx vitest run --project integration` | 180 passed |
| Browser (local production build) | `npm run build && PW_CHANNEL=chrome npx playwright test` | 26 passed |

## Operational status of integrations

| Integration | Operational? |
|---|---|
| Browser SDK (study sessions, in-task question) | Not re-verified in this release. Refuses sample projects |
| UX Director (Anthropic or Gemini) | Only when a provider key is configured. Guests never call it |
| Study link source capture and channel CSV import | Yes |
| Meta Ads, Google Ads, Shopify | No. Planned |
| Traffic splitting or deploying page versions | No. Planned; the owner runs the split |
| Demo video and pitch deck | Yes. Linked from landing section 12 and judge step 8 |

## Known limitations

- **Render not redeployed.** The old Render service runs older code against the shared schema and does not know the guest grant source.
- **In-task wording on real stores.** Real stores still ask "What were you expecting here?" until an SDK release.
- **SDK guard is on sample projects, not guest owners.** Launch is refused for guests, but the SDK itself doesn't check the owner.
- **Opportunities before human approval.** Also created when a UX Director report is scored ready.
- **Guests can't sign up from the demo.** They must sign out first.
- **No screen-reader audit** with real assistive technology yet.
- **Privacy and Terms** are drafts pending legal review.
