# Evidence ledger: ecommerce landing page

Checked 2026-12-07. Shopify Community quotes were copied from each thread's raw post body (Discourse JSON at `<thread-url>.json`), not from search snippets or summaries. Shopify Community renders apostrophes as curly `’` (U+2019), and the TypeScript strings keep them.

Code: `packages/shared/src/research.ts` (`MERCHANT_QUOTES`, `SHOPPER_STATS`).

Reddit was not used.

## Shared limitations (apply to every merchant quote)

- These are self-selected forum posters asking for help. They are not First Five customers, users, or interviewees.
- Most are new or small stores, often dropshipping, running paid social ads. Their problem may be product, offer, or traffic quality as much as "not knowing why".
- Quotes show that the problem exists and how merchants describe it. They do not show how common it is.
- Usernames are public forum handles. The site shows only the source and date, not the handle.

---

## Q1. "Figuring out what's wrong" (March 2025)

| Field | Value |
|---|---|
| Source URL | https://community.shopify.com/t/getting-checkout-traffic-but-still-0-sales-desperately-need-insight/401913 |
| Thread title | Getting Checkout Traffic but Still 0 Sales – Desperately Need Insight |
| Author (public handle) | RBuss01 |
| Exact quotation | I’m having a really tough time figuring out what’s wrong with my Shopify store funnel. |
| Also verbatim in the same post | So now I’m stuck — I have solid traffic, real checkout visits, working payments, competitive pricing — but zero conversions. |
| Publication date | 2025-03-20 (03:42 UTC) |
| Context | Running TikTok ads with good click-through. Saw nobody reach checkout, so changed "Add to Cart" to route straight to checkout. Then got checkout visits but no purchases. Test orders via PayPal and card worked. |
| Verification status | Verified exact. The brief's expected text "I'm having a really tough time figuring out what's wrong" is an exact prefix, but the original uses curly `’`, not ASCII `'`, and the sentence goes on with "with my Shopify store funnel." |
| Why it matters | A merchant changes the checkout flow and still cannot see why shoppers don't buy. This is the gap First Five targets. |
| Used on site | Landing section 2, "Getting visitors is hard enough. Figuring out why they don't buy shouldn't be.": first of the two shorter quotes, with source link |
| Limitations | Shared limitations. The merchant says about 20 of the checkout visits were their own tests. |

## Q2. Meta ads traffic, no sales (December 2025)

| Field | Value |
|---|---|
| Source URL | https://community.shopify.com/t/struggling-to-turn-meta-ads-traffic-into-sales/579580 |
| Thread title | Struggling to turn Meta ads traffic into sales |
| Author (public handle) | NoveClo |
| Exact quotation | I’ve been spending a fair bit on Meta ads and I’m getting the traffic to the store, but I’m really struggling to turn that traffic into sales. |
| Also verbatim | CTR and visits seem decent, but conversions just aren’t happening and it’s proving really difficult to crack. |
| Publication date | 2025-12-14 (20:58 UTC) |
| Context | UK minimalist streetwear store. Asks what to look at first: product page, ads, offers or trust. |
| Verification status | Verified exact |
| Why it matters | Recent (2025) and a clear case of paying for traffic without knowing which part of the store is failing. |
| Used on site | Landing section 2, "Getting visitors is hard enough. Figuring out why they don't buy shouldn't be.": second of the two shorter quotes, with source link |
| Limitations | Shared limitations. No numbers are given. |

## Q3. Traffic but no sales (May 2021)

| Field | Value |
|---|---|
| Source URL | https://community.shopify.com/t/why-am-i-getting-traffic-but-no-sales-on-my-online-store/47055 |
| Thread title | Why am I getting traffic but no sales on my online store? |
| Author (public handle) | Emig |
| Exact quotation | I am not sure what else I can do or what the reason is. |
| Surrounding verbatim | I have pretty good traffic, over 200-300 people a day, but no one purchases! |
| Publication date | 2021-05-19 (19:38 UTC) |
| Context | Running ads for 2.5 months with one sale that wasn't from family or friends. Considering closing the store. |
| Verification status | Verified exact. Matches the brief's expected text, which has no apostrophes. "200-300" in the original uses a hyphen. |
| Why it matters | States directly that the owner does not know the reason, despite steady traffic. |
| Used on site | Landing section 2, "Getting visitors is hard enough. Figuring out why they don't buy shouldn't be.": the large lead quote, with its context line and source link |
| Limitations | Shared limitations. 2021 is old, so use it with the newer quotes. |

## Q4. Added to cart, no sales; removed the button (March 2024)

| Field | Value |
|---|---|
| Source URL | https://community.shopify.com/t/why-is-there-high-traffic-but-no-sales-on-our-e-commerce-site/309288 |
| Thread title | Why is there high traffic but no sales on our e-commerce site? |
| Author (public handle) | iwantthistoday |
| Exact quotation | But, we got 60 added to cart and 0 sales until now. |
| Also verbatim | Then, we removed the add to cart button in order to reduce steps for buying. |
| Publication date | 2024-03-28 (14:25 UTC) |
| Context | New store on Meta ads: about 100 visitors a day, 450 over 4 days, 60 add-to-carts, 0 sales. They removed the add to cart button with no way to tell whether it helped. "We can barely affort paying for ads" (sic). |
| Verification status | Verified exact |
| Why it matters | Shows a site change made on a guess, with no measurement. |
| Used on site | Ledger only. It is in `MERCHANT_QUOTES` but the page shows only the lead quote and the next two, so it is not displayed. |
| Limitations | Shared limitations. Small sample of 4 days. |

## Q5. Spent $200 on ads, no add to cart (October 2026). Recorded but not used.

| Field | Value |
|---|---|
| Source URL | https://community.shopify.com/t/600-vistors-but-no-add-to-cart-or-purchase/699104 |
| Author (public handle) | noel96 |
| Exact quotation | I have arleady spend more than $200 USD on ads, this makes me feel very dissapointed |
| Publication date | 2026-10-16 |
| Context | Store a week old. Google and Meta campaigns bring visitors who leave in under a minute with no add to cart or purchase. |
| Verification status | Verified exact (spelling errors are in the original) |
| Why it matters | Most recent example. |
| Used on site | Ledger only. Not in `MERCHANT_QUOTES`. The typos would read as mockery if quoted on the page. Kept as a backup. |
| Limitations | Shared limitations. Store one week old. |

---

## S1. Baymard Institute shopper statistics

| Field | Value |
|---|---|
| Source URL | https://baymard.com/lists/cart-abandonment-rate |
| Page title / date | "Cart Abandonment Rate: 50 Statistics & Why People Abandon (2026)", by Richard Lam, published and updated 2026-10-28 (page metadata `datePublished` / `dateModified`) |
| Exact wording (headline) | "our latest quantitative study of reasons for abandonment found that 42% of US online shoppers have abandoned a cart because “I was just browsing / not ready to buy”" |
| Exact wording (other reasons) | "if we ignore the “just browsing” segment, and instead look at the remaining reasons for abandonments we get the following distribution: 40% Extra costs too high (shipping, tax, fees) 20% Delivery was too slow 19% I didn't trust the site with my credit card information 18% The site wanted me to create an account 17% Too long / complicated checkout process ..." |
| Respondent base, headline 42% | US online shoppers, as the page words it. The current page does not say "US adults", does not mention a "last 3 months" window, and does not give a sample size. |
| Respondent base, 40% / 20% / 19% | A different denominator: the "remaining reasons for abandonments" after the just-browsing segment is removed, so shoppers who abandoned for reasons other than browsing. Do not add these to the 42% or compare them with it. |
| Survey year | Not stated on the page. The page is dated 2026. The study link (`/premium/quant-insights/GC050`) is paywalled. Use "Baymard Institute, 2026" for the page and do not name a fieldwork year. |
| Version note | The Wayback snapshot of 2026-06-03 showed older figures: 43% just browsing; 39% extra costs, 21% delivery too slow, 19% didn't trust the site, 19% forced account. The current page (2026-10-28) has 42 / 40 / 20 / 19 / 18. Recheck before launch, because Baymard updates these figures. |
| Verification status | Verified exact for the figures and wording on the live page. Base: verified paraphrase only (population named, sample size and time window not published). "Last 3 months" and "US adults": Not verifiable on the current page. |
| Why it matters | Even after removing casual browsers, the top reasons shoppers leave are costs, delivery and trust. A merchant can't see these from traffic numbers alone, which is the problem First Five addresses. |
| Used on site | Landing section 2, "Getting visitors is hard enough. Figuring out why they don't buy shouldn't be.": the 42% "just browsing" headline only, shown beside the quotes with a link to the page. The 40% / 20% / 19% / 18% reasons (`SHOPPER_STATS.otherReasons`) are ledger only and not displayed. |
| Limitations | Only US shoppers, not India or other markets. These are self-reported survey answers, not observed behavior. Cart abandonment is one point in the funnel and does not cover shoppers who leave before adding to cart. Baymard sells UX research, so the framing supports its own offering. |

## Not verifiable / not used

- Reddit threads were not checked (automated fetches are unreliable) and none are used.
- The Baymard sample size, fieldwork year and "last 3 months" wording are not on the current public page. Do not add them to site copy.
- Third-party pages quote other Baymard "just browsing" figures (48%, 58.6%). These come from older study versions and were not used.
