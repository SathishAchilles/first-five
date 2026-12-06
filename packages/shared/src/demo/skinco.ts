/**
 * VELORA Skin: the one fictional store behind the landing page, the judge
 * walkthrough and every seeded demo workspace. It matches the submission deck
 * and product video (one product, the Daily Barrier Moisturiser). All of it is
 * sample data. Change a figure here and every surface follows; never copy these
 * numbers into a component.
 *
 * (File keeps its old name so existing imports keep working; SKIN_AND_CO is an
 * alias of VELORA for the same reason.)
 */

export type ChannelKey = "instagram_ads" | "meta_ads" | "google_ads" | "organic_search" | "social" | "referral" | "email" | "direct" | "other";
export type ProblemKey = "missing_info" | "delivery_cost" | "just_browsing" | "ad_mismatch" | "price" | "routine";
export type Rating = "low" | "medium" | "high";
export type MetricKey = "add_to_cart_rate" | "purchase_conversion" | "checkout_completion" | "task_completion";
/** What First Five recommends doing about a finding. Not every problem needs a website change. */
export type OpportunityAction = "review_ads" | "improve_page" | "review_offer" | "keep_investigating";

export const ACTION_LABELS: Record<OpportunityAction, { finding: string; action: string; detail: string }> = {
  review_ads: {
    finding: "The wrong shoppers are arriving",
    action: "Review the ads",
    detail: "The ad promises something the product isn't. Fix the message before changing the page.",
  },
  improve_page: {
    finding: "Shoppers can't find what they need",
    action: "Improve the page",
    detail: "The answer exists but shoppers can't see it in time. Make it easy to find and test the change.",
  },
  review_offer: {
    finding: "The offer doesn't meet expectations",
    action: "Review the offer",
    detail: "Price, size or delivery terms put shoppers off. A page change won't fix the offer itself.",
  },
  keep_investigating: {
    finding: "There isn't enough evidence yet",
    action: "Keep investigating",
    detail: "A few answers are a clue, not a pattern. Ask more shoppers before changing anything.",
  },
};

export const SAMPLE_DATA_LABEL = "Sample store. All data is fictional.";
export const SIMULATED_RESULTS_LABEL = "Simulated results for the fictional VELORA store, not real First Five customer performance.";

export interface DemoProduct {
  slug: string;
  name: string;
  price: number;
  size: string;
  description: string;
  benefits: string[];
  ingredients: string[];
  /** Shown only in the improved page: the full list with a fragrance-free note. */
  fullIngredients: string;
  skinTypes: string[];
  rating: number;
  reviewCount: number;
  reviews: { author: string; rating: number; text: string }[];
}

const product: DemoProduct = {
  slug: "daily-barrier-moisturiser",
  name: "Daily Barrier Moisturiser",
  price: 28,
  size: "50 ml",
  description: "A light daily cream that helps calm dry, tight skin and support the skin barrier.",
  benefits: ["Calms dryness and tightness", "Light, non-greasy finish", "Suitable for daily use"],
  ingredients: ["Ceramides", "Squalane", "Panthenol"],
  fullIngredients:
    "Aqua, Glycerin, Squalane, Caprylic/Capric Triglyceride, Ceramide NP, Ceramide AP, Ceramide EOP, Panthenol, Cetearyl Alcohol, Phytosphingosine, Sodium Hyaluronate, Tocopherol. Fragrance-free.",
  skinTypes: ["Dry", "Normal", "Sensitive"],
  rating: 4.4,
  reviewCount: 18,
  reviews: [
    { author: "Priya", rating: 5, text: "My cheeks stopped feeling tight within a week." },
    { author: "Hannah", rating: 4, text: "Sinks in fast. Nice under sunscreen." },
    { author: "Marcus", rating: 4, text: "Good for winter. I'd buy a bigger size." },
  ],
};

export interface DemoChannel {
  key: ChannelKey;
  label: string;
  visitors: number;
  orders: number;
  spend: number;
  /** Study sessions in the demo workspace that came from this channel. */
  sessions: number;
}

/** 30-day totals. Visitors and orders add up to STORE_METRICS. */
const channels: DemoChannel[] = [
  { key: "instagram_ads", label: "Instagram ads", visitors: 7_200, orders: 144, spend: 5_400, sessions: 50 },
  { key: "organic_search", label: "Google search", visitors: 4_800, orders: 144, spend: 0, sessions: 40 },
  { key: "referral", label: "Creator referrals", visitors: 3_000, orders: 84, spend: 1_200, sessions: 30 },
  { key: "direct", label: "Direct", visitors: 1_800, orders: 42, spend: 0, sessions: 0 },
  { key: "social", label: "Social (organic)", visitors: 1_200, orders: 18, spend: 0, sessions: 0 },
];

const AOV = 34;
const visitors = channels.reduce((n, c) => n + c.visitors, 0);
const orders = channels.reduce((n, c) => n + c.orders, 0);

export const STORE_METRICS = {
  periodDays: 30,
  visitors,
  orders,
  /** Percent, e.g. 2.4 */
  conversionPct: Math.round((orders / visitors) * 10_000) / 100,
  aov: AOV,
  revenue: orders * AOV,
  currency: "USD",
} as const;

/** The three example shoppers used on the landing page and in the walkthrough. */
export interface DemoJourney {
  key: "instagram" | "google" | "creator";
  channel: ChannelKey;
  source: string;
  adMessage: string;
  wanted: string;
  did: string[];
  leftBecause: string;
  problem: ProblemKey;
  recommendation: string;
  action: OpportunityAction;
}

const journeys: DemoJourney[] = [
  {
    key: "instagram",
    channel: "instagram_ads",
    source: "Instagram ad",
    adMessage: "Dry, tight skin? Meet your new daily cream.",
    wanted: "Something for dry skin, maybe later",
    did: ["Viewed the product benefits", "Scrolled to the price", "Left after 40 seconds"],
    leftBecause: "Just browsing, not ready to buy yet",
    problem: "just_browsing",
    recommendation: "Offer an easy way to come back, like saving it for later, instead of pushing a discount.",
    action: "improve_page",
  },
  {
    key: "google",
    channel: "organic_search",
    source: "Google search",
    adMessage: "Searched: moisturiser for sensitive skin",
    wanted: "A cream that's safe for sensitive skin",
    did: ["Opened the ingredients", "Read the reviews", "Checked the ingredients again"],
    leftBecause: "Couldn't find whether it's fragrance-free",
    problem: "missing_info",
    recommendation: "Make the verified ingredient list easy to find, including that it's fragrance-free.",
    action: "improve_page",
  },
  {
    key: "creator",
    channel: "referral",
    source: "Creator video",
    adMessage: "The cream she recommended in her winter routine",
    wanted: "The exact cream the creator used",
    did: ["Added it to the cart", "Opened checkout", "Saw the delivery cost"],
    leftBecause: "Delivery cost was a surprise",
    problem: "delivery_cost",
    recommendation: "Show the delivery cost and free-delivery threshold before checkout.",
    action: "improve_page",
  },
];

export interface DemoProblem {
  key: ProblemKey;
  channel: ChannelKey | null;
  title: string;
  summary: string;
  step: string;
  affectedSessions: number;
  /** Sessions that showed the problem's evidence pool (the "of N" in "9 of 40"). */
  outOf: number;
  completedAnyway: number;
  /** What shoppers said on the in-page question, word for word. */
  quotes: string[];
  /** What shoppers wrote in the short after-visit question: different words, same meaning. */
  afterVisit: string[];
  evidenceStrength: "inconclusive" | "limited" | "supported";
}

const problems: DemoProblem[] = [
  {
    key: "missing_info",
    channel: "organic_search",
    title: "Sensitive-skin shoppers can't find whether it's fragrance-free",
    summary: "Shoppers from sensitive-skin searches open the ingredients, read reviews and check again, then leave without the answer.",
    step: "Product page",
    affectedSessions: 9,
    outOf: 40,
    completedAnyway: 1,
    quotes: ["I couldn't find whether it's fragrance-free.", "Is there any fragrance in this?", "Where's the full ingredient list?", "Does it have essential oils?"],
    afterVisit: ["Wanted to check it was fragrance-free and couldn't.", "Couldn't tell if there's fragrance in it, so I left.", "I needed the full ingredients for my sensitive skin.", "Not sure it suits my skin without the ingredient list."],
    evidenceStrength: "supported",
  },
  {
    key: "delivery_cost",
    channel: "referral",
    title: "Creator shoppers are surprised by the delivery cost",
    summary: "Shoppers from the creator video add the cream to the cart, then stop when the $6 delivery appears at checkout.",
    step: "Checkout",
    affectedSessions: 8,
    outOf: 30,
    completedAnyway: 1,
    quotes: ["Delivery cost too high.", "$6 delivery on a $28 cream?", "I didn't see delivery until checkout."],
    afterVisit: ["The delivery charge put me off.", "Didn't expect to pay for delivery.", "Delivery showed up too late in checkout."],
    evidenceStrength: "supported",
  },
  {
    key: "just_browsing",
    channel: "instagram_ads",
    title: "Instagram shoppers are browsing, not ready to buy",
    summary: "Many Instagram shoppers look at the benefits and price, then say they're just looking for now.",
    step: "Product page",
    affectedSessions: 12,
    outOf: 50,
    completedAnyway: 0,
    quotes: ["Just looking for now.", "I'll come back later.", "Saving this for payday."],
    afterVisit: ["Only having a look today.", "Might buy it another time.", "Not ready to buy yet."],
    evidenceStrength: "limited",
  },
  {
    key: "ad_mismatch",
    channel: "instagram_ads",
    title: "The glow ad brings shoppers looking for a serum",
    summary: "One Instagram ad shows a glowing serum-style shot, so some shoppers expect a serum and leave when they find a cream.",
    step: "Product page",
    affectedSessions: 7,
    outOf: 50,
    completedAnyway: 0,
    quotes: ["I thought this was a serum.", "The ad looked like a glow serum."],
    afterVisit: ["I was expecting a serum from the ad.", "Not the product I thought the ad showed."],
    evidenceStrength: "limited",
  },
  {
    key: "price",
    channel: null,
    title: "Some shoppers want a smaller, cheaper size",
    summary: "A few shoppers say $28 is a lot to try something new and ask for a travel size.",
    step: "Product page",
    affectedSessions: 5,
    outOf: 120,
    completedAnyway: 1,
    quotes: ["$28 is a lot for 50 ml.", "Is there a smaller size to try?"],
    afterVisit: ["Too much to spend on something I haven't tried.", "I'd try a smaller size first."],
    evidenceStrength: "limited",
  },
  {
    key: "routine",
    channel: null,
    title: "A few shoppers ask how it fits their routine",
    summary: "Three shoppers asked whether they can use it with retinol. Too few to act on yet.",
    step: "Product page",
    affectedSessions: 3,
    outOf: 120,
    completedAnyway: 1,
    quotes: ["Can I use it with retinol?"],
    afterVisit: ["Wasn't sure how it fits with my other products."],
    evidenceStrength: "inconclusive",
  },
];

export interface DemoOpportunity {
  key: string;
  problem: ProblemKey;
  title: string;
  suggestion: string;
  action: OpportunityAction;
  impact: Rating;
  effort: Rating;
  status: "open" | "planned" | "testing" | "fixed" | "dismissed";
  learning: string | null;
}

const opportunities: DemoOpportunity[] = [
  {
    key: "opp_ingredients",
    problem: "missing_info",
    title: "Make verified ingredient information easier to find",
    suggestion: "Show the full ingredient list and a clear fragrance-free note next to Add to cart.",
    action: "improve_page",
    impact: "high",
    effort: "low",
    status: "testing",
    learning: null,
  },
  {
    key: "opp_delivery",
    problem: "delivery_cost",
    title: "Show the delivery cost before checkout",
    suggestion: "Show the $6 delivery cost and the free-delivery threshold under the price.",
    action: "improve_page",
    impact: "high",
    effort: "low",
    status: "fixed",
    learning: "Showing delivery under the price lifted purchases from creator traffic. Shipped to everyone.",
  },
  {
    key: "opp_browsing",
    problem: "just_browsing",
    title: "Let browsing shoppers save it for later",
    suggestion: "Add a simple save-for-later or email reminder instead of a discount pop-up.",
    action: "improve_page",
    impact: "medium",
    effort: "medium",
    status: "open",
    learning: "A discount pop-up on arrival lowered purchases. Try a gentle way to come back instead.",
  },
  {
    key: "opp_ad",
    problem: "ad_mismatch",
    title: "Match the glow ad to the cream it sells",
    suggestion: "Change the Instagram glow ad so it shows the cream and says it's a moisturiser.",
    action: "review_ads",
    impact: "medium",
    effort: "low",
    status: "open",
    learning: null,
  },
  {
    key: "opp_size",
    problem: "price",
    title: "Consider a smaller trial size",
    suggestion: "Look at offering a 15 ml trial size or a sample with the first order.",
    action: "review_offer",
    impact: "medium",
    effort: "high",
    status: "open",
    learning: null,
  },
  {
    key: "opp_routine",
    problem: "routine",
    title: "Find out how shoppers use it with other products",
    suggestion: "Ask more shoppers about their routine before changing the page.",
    action: "keep_investigating",
    impact: "low",
    effort: "low",
    status: "open",
    learning: null,
  },
];

export interface DemoVariantResult {
  visitors: number;
  conversions: number;
}

export interface DemoExperiment {
  key: string;
  opportunity: string;
  name: string;
  hypothesis: string;
  changeDescription: string;
  primaryMetric: MetricKey;
  secondaryMetrics: MetricKey[];
  minSamplePerVariant: number;
  status: "running" | "completed";
  startedDaysAgo: number;
  completedDaysAgo: number | null;
  decision: "ship" | "do_not_ship" | "retest" | null;
  learning: string | null;
  /** What First Five recommends from the numbers so far. */
  recommendation: string;
  variants: {
    key: "original" | "variant";
    name: string;
    description: string;
    results: Partial<Record<MetricKey, DemoVariantResult>>;
  }[];
}

const experiments: DemoExperiment[] = [
  {
    key: "exp_ingredients",
    opportunity: "opp_ingredients",
    name: "Full ingredient list next to Add to cart",
    hypothesis:
      "If we show the full ingredient list and a fragrance-free note next to Add to cart, then more sensitive-skin shoppers will buy because 9 of 40 of them left without finding it.",
    changeDescription: "Show the full ingredient list and a clear fragrance-free note next to Add to cart.",
    primaryMetric: "purchase_conversion",
    secondaryMetrics: ["add_to_cart_rate"],
    minSamplePerVariant: 2_000,
    status: "running",
    startedDaysAgo: 9,
    completedDaysAgo: null,
    decision: null,
    learning: null,
    recommendation: "Keep testing. The gap could still be chance.",
    variants: [
      {
        key: "original",
        name: "Original",
        description: "Ingredients are inside a collapsed tab.",
        results: { purchase_conversion: { visitors: 1_000, conversions: 24 }, add_to_cart_rate: { visitors: 1_000, conversions: 71 } },
      },
      {
        key: "variant",
        name: "Ingredients up front",
        description: "Full ingredient list and fragrance-free note beside Add to cart.",
        results: { purchase_conversion: { visitors: 1_000, conversions: 30 }, add_to_cart_rate: { visitors: 1_000, conversions: 86 } },
      },
    ],
  },
  {
    key: "exp_delivery",
    opportunity: "opp_delivery",
    name: "Delivery cost under the price",
    hypothesis:
      "If we show the delivery cost under the price, then more creator shoppers will finish checkout because 8 of 30 of them stopped when delivery appeared.",
    changeDescription: "Show the $6 delivery cost and the free-delivery threshold under the price.",
    primaryMetric: "purchase_conversion",
    secondaryMetrics: ["checkout_completion"],
    minSamplePerVariant: 2_000,
    status: "completed",
    startedDaysAgo: 40,
    completedDaysAgo: 26,
    decision: "ship",
    learning: "Showing delivery under the price lifted purchases from creator traffic. Shipped to everyone.",
    recommendation: "Ship it. The lift held with enough shoppers.",
    variants: [
      { key: "original", name: "Original", description: "Delivery cost appears at checkout.", results: { purchase_conversion: { visitors: 2_500, conversions: 60 } } },
      { key: "variant", name: "Delivery under the price", description: "Delivery cost and free-delivery threshold shown under the price.", results: { purchase_conversion: { visitors: 2_500, conversions: 90 } } },
    ],
  },
  {
    key: "exp_popup",
    opportunity: "opp_browsing",
    name: "Discount pop-up on arrival",
    hypothesis: "If we show a 10% discount pop-up to Instagram shoppers on arrival, then more will buy because many said they were just browsing.",
    changeDescription: "Show a 10% discount pop-up on the first page view.",
    primaryMetric: "purchase_conversion",
    secondaryMetrics: [],
    minSamplePerVariant: 2_000,
    status: "completed",
    startedDaysAgo: 22,
    completedDaysAgo: 8,
    decision: "do_not_ship",
    learning: "A discount pop-up on arrival lowered purchases. Try a gentle way to come back instead.",
    recommendation: "Don't ship. Purchases went down.",
    variants: [
      { key: "original", name: "Original", description: "No pop-up.", results: { purchase_conversion: { visitors: 2_000, conversions: 48 } } },
      { key: "variant", name: "Discount pop-up", description: "10% pop-up on arrival.", results: { purchase_conversion: { visitors: 2_000, conversions: 28 } } },
    ],
  },
];

// ───────────────────────────── Study sessions ─────────────────────────────

const PRODUCT_PATH = "/products/daily-barrier-moisturiser";

/** The optional question First Five asks on the page when a shopper seems stuck. */
export const CONTEXTUAL_QUESTION = "Was there anything you couldn't find about this product?";

export const DEMO_STUDY = {
  name: "Find a moisturiser that suits you and buy it",
  task: "You're looking for a daily moisturiser. Find one that suits your skin and buy it.",
  startPath: PRODUCT_PATH,
  goalPagePath: "/order/confirmed",
  timeLimitSeconds: 600,
  milestones: [
    { label: "Product page", type: "page_reached" as const, target: PRODUCT_PATH },
    { label: "Cart", type: "page_reached" as const, target: "/cart" },
    { label: "Checkout", type: "page_reached" as const, target: "/checkout" },
  ],
  inTaskQuestion: CONTEXTUAL_QUESTION,
};

export interface DemoSessionEvent {
  name: "ff_page_viewed" | "ff_element_clicked" | "ff_goal_reached" | "ff_prompt_shown" | "ff_prompt_answered";
  offsetSec: number;
  path: string;
  elementKey?: string;
  label?: string;
  prompt?: { trigger: "stall" | "back_and_forth" | "stuck"; stepIndex: number; answer?: string };
}

export interface DemoSession {
  index: number;
  label: string;
  channel: ChannelKey;
  utm: { source: string; medium: string; campaign: string } | null;
  referrerDomain: string | null;
  hasGclid: boolean;
  hasFbclid: boolean;
  problem: ProblemKey | null;
  completed: boolean;
  startedHoursAgo: number;
  durationSec: number;
  events: DemoSessionEvent[];
  /** The answer to the in-page question (also recorded in the events), if one was given. */
  feedback: string | null;
  /** The answer to the after-visit question, if the shopper wrote one. Never a copy of the in-page answer. */
  afterVisit: string | null;
}

/** After-visit answers from some shoppers who bought without a problem. */
export const NEUTRAL_AFTER_VISIT = ["Easy, found what I needed.", "Quick and simple.", "Straightforward, no problems."] as const;

/** Event offsets (seconds) for the featured shopper; they match VELORA.storyJourney. */
const STORY_OFFSETS = { ingredients: 31, reviews: 84, ingredientsAgain: 118, asked: 130, answered: 140 } as const;

const SOURCE_BY_CHANNEL: Record<string, Pick<DemoSession, "utm" | "referrerDomain" | "hasGclid" | "hasFbclid">> = {
  instagram_ads: { utm: { source: "instagram", medium: "paid_social", campaign: "dry_skin_winter" }, referrerDomain: "instagram.com", hasGclid: false, hasFbclid: true },
  organic_search: { utm: null, referrerDomain: "google.com", hasGclid: false, hasFbclid: false },
  referral: { utm: { source: "creator", medium: "referral", campaign: "winter_routine_video" }, referrerDomain: "youtube.com", hasGclid: false, hasFbclid: false },
};

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1_664_525 + 1_013_904_223) >>> 0;
    return s / 2 ** 32;
  };
}

/** Sessions per channel: problem cohorts first, the rest had no problem (most of them bought). */
const COHORTS: { channel: ChannelKey; problem: ProblemKey | null; count: number; completed: number }[] = [
  { channel: "organic_search", problem: "missing_info", count: 9, completed: 1 },
  { channel: "organic_search", problem: "price", count: 2, completed: 0 },
  { channel: "organic_search", problem: "routine", count: 2, completed: 1 },
  { channel: "organic_search", problem: null, count: 27, completed: 20 },
  { channel: "referral", problem: "delivery_cost", count: 8, completed: 1 },
  { channel: "referral", problem: "price", count: 2, completed: 1 },
  { channel: "referral", problem: null, count: 20, completed: 15 },
  { channel: "instagram_ads", problem: "just_browsing", count: 12, completed: 0 },
  { channel: "instagram_ads", problem: "ad_mismatch", count: 7, completed: 0 },
  { channel: "instagram_ads", problem: "price", count: 1, completed: 0 },
  { channel: "instagram_ads", problem: "routine", count: 1, completed: 0 },
  { channel: "instagram_ads", problem: null, count: 29, completed: 18 },
];

/** The walkthrough's featured shopper: Google, sensitive skin, fragrance question, left. */
export const STORY_SHOPPER_LABEL = "Shopper 001";

function buildSessions(): DemoSession[] {
  const rand = rng(20261207);
  const slots: { channel: ChannelKey; problem: ProblemKey | null; completed: boolean }[] = [];
  for (const c of COHORTS) for (let i = 0; i < c.count; i++) slots.push({ channel: c.channel, problem: c.problem, completed: i < c.completed });
  // Keep the featured shopper first, shuffle the rest deterministically.
  const first = slots.findIndex((s) => s.problem === "missing_info" && !s.completed);
  const featured = slots.splice(first, 1)[0]!;
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [slots[i], slots[j]] = [slots[j]!, slots[i]!];
  }
  slots.unshift(featured);
  const quoteUse: Record<string, number> = {};
  const afterUse: Record<string, number> = {};
  let neutralUse = 0;
  return slots.map((slot, index) => {
    const problem = slot.problem ? problems.find((p) => p.key === slot.problem)! : null;
    let quote: string | null = null;
    if (problem) {
      const n = quoteUse[problem.key] ?? 0;
      quoteUse[problem.key] = n + 1;
      quote = problem.quotes[n % problem.quotes.length]!;
    }
    const events: DemoSessionEvent[] = [{ name: "ff_page_viewed", offsetSec: 0, path: PRODUCT_PATH }];
    let t = 8 + Math.floor(rand() * 12);
    const click = (key: string, label: string, gap: number) => {
      t += gap;
      events.push({ name: "ff_element_clicked", offsetSec: t, path: PRODUCT_PATH, elementKey: key, label });
    };
    const ask = (stepIndex: number, path: string, trigger: "stall" | "back_and_forth") => {
      t += 12;
      events.push({ name: "ff_prompt_shown", offsetSec: t, path, prompt: { trigger, stepIndex } });
      t += 10;
      events.push({ name: "ff_prompt_answered", offsetSec: t, path, prompt: { trigger, stepIndex, answer: quote! } });
    };
    if (problem?.key === "missing_info") {
      click("tab-ingredients", "Ingredients", 20 + Math.floor(rand() * 20));
      click("tab-reviews", "Reviews", 40 + Math.floor(rand() * 30));
      click("tab-ingredients", "Ingredients", 30 + Math.floor(rand() * 20));
      ask(0, PRODUCT_PATH, "back_and_forth");
    } else if (problem && problem.key !== "delivery_cost") {
      click("benefits", "Benefits", 15 + Math.floor(rand() * 20));
      if (problem.key !== "just_browsing") click("tab-reviews", "Reviews", 20 + Math.floor(rand() * 20));
      ask(0, PRODUCT_PATH, "stall");
    } else {
      click("tab-reviews", "Reviews", 20 + Math.floor(rand() * 30));
    }
    const reachesCart = slot.completed || problem?.key === "delivery_cost";
    if (reachesCart) {
      click("add-to-cart", "Add to cart", 10);
      t += 5;
      events.push({ name: "ff_page_viewed", offsetSec: t, path: "/cart" });
      t += 20;
      events.push({ name: "ff_page_viewed", offsetSec: t, path: "/checkout" });
      if (problem?.key === "delivery_cost") ask(2, "/checkout", "stall");
    }
    if (slot.completed) {
      t += 40 + Math.floor(rand() * 30);
      events.push({ name: "ff_page_viewed", offsetSec: t, path: "/order/confirmed" });
      events.push({ name: "ff_goal_reached", offsetSec: t, path: "/order/confirmed" });
    }
    let afterVisit: string | null = null;
    if (problem) {
      const n = afterUse[problem.key] ?? 0;
      afterUse[problem.key] = n + 1;
      afterVisit = problem.afterVisit[n % problem.afterVisit.length]!;
    } else if (slot.completed && index % 3 === 0) {
      afterVisit = NEUTRAL_AFTER_VISIT[neutralUse++ % NEUTRAL_AFTER_VISIT.length]!;
    }
    if (index === 0) {
      // The featured shopper follows the walkthrough timeline exactly.
      const o = STORY_OFFSETS;
      events.length = 0;
      events.push(
        { name: "ff_page_viewed", offsetSec: 0, path: PRODUCT_PATH },
        { name: "ff_element_clicked", offsetSec: o.ingredients, path: PRODUCT_PATH, elementKey: "tab-ingredients", label: "Ingredients" },
        { name: "ff_element_clicked", offsetSec: o.reviews, path: PRODUCT_PATH, elementKey: "tab-reviews", label: "Reviews" },
        { name: "ff_element_clicked", offsetSec: o.ingredientsAgain, path: PRODUCT_PATH, elementKey: "tab-ingredients", label: "Ingredients" },
        { name: "ff_prompt_shown", offsetSec: o.asked, path: PRODUCT_PATH, prompt: { trigger: "back_and_forth", stepIndex: 0 } },
        { name: "ff_prompt_answered", offsetSec: o.answered, path: PRODUCT_PATH, prompt: { trigger: "back_and_forth", stepIndex: 0, answer: quote! } },
      );
      t = o.answered;
    }
    return {
      index,
      label: `Shopper ${String(index + 1).padStart(3, "0")}`,
      channel: slot.channel,
      ...SOURCE_BY_CHANNEL[slot.channel]!,
      problem: problem?.key ?? null,
      completed: slot.completed,
      startedHoursAgo: 2 + Math.floor((index / slots.length) * 24 * 20) + Math.floor(rand() * 6),
      durationSec: t + 5,
      events,
      feedback: quote,
      afterVisit,
    };
  });
}

const sessions = buildSessions();

export interface DemoChannelDay {
  dayOffset: number;
  channel: ChannelKey;
  visitors: number;
  orders: number;
  revenue: number;
  spend: number;
}

function splitEven(total: number, days: number, rand: () => number): number[] {
  const weights = Array.from({ length: days }, () => 0.8 + rand() * 0.4);
  const sum = weights.reduce((a, b) => a + b, 0);
  const parts = weights.map((w) => Math.floor((w / sum) * total));
  parts[days - 1]! += total - parts.reduce((a, b) => a + b, 0);
  return parts;
}

function buildChannelDays(): DemoChannelDay[] {
  const rand = rng(424242);
  const rows: DemoChannelDay[] = [];
  for (const c of channels) {
    const v = splitEven(c.visitors, STORE_METRICS.periodDays, rand);
    const o = splitEven(c.orders, STORE_METRICS.periodDays, rand);
    const s = splitEven(c.spend, STORE_METRICS.periodDays, rand);
    for (let d = 0; d < STORE_METRICS.periodDays; d++) {
      const ord = Math.min(o[d]!, v[d]!);
      rows.push({ dayOffset: STORE_METRICS.periodDays - d, channel: c.key, visitors: v[d]!, orders: ord, revenue: ord * AOV, spend: s[d]! });
    }
  }
  return rows;
}

export const VELORA = {
  name: "VELORA Skin",
  brand: "VELORA",
  tagline: "Simple, gentle skincare. One moisturiser, made well.",
  websiteUrl: "https://velora-skin.example",
  currency: "USD",
  delivery: { charge: 6, freeAbove: 40 },
  products: [product],
  heroProduct: product,
  channels,
  channelDays: buildChannelDays(),
  journeys,
  problems,
  mainProblem: problems[0]!,
  opportunities,
  experiments,
  headlineExperiment: experiments[0]!,
  study: DEMO_STUDY,
  sessions,
  contextualQuestion: CONTEXTUAL_QUESTION,
  report: {
    title: "Why VELORA shoppers leave without buying",
    summary:
      "Shoppers leave for different reasons depending on where they came from. Sensitive-skin shoppers from Google can't find whether the cream is fragrance-free. Creator shoppers are surprised by delivery. Many Instagram shoppers are just browsing, and one ad brings people looking for a serum.",
  },
  /** The featured sensitive-skin shopper, used on the landing page and in the walkthrough. */
  storyJourney: [
    { at: "00:00", kind: "observed", text: "Arrived from a Google search for sensitive-skin moisturiser" },
    { at: "00:31", kind: "observed", text: "Opened the ingredients" },
    { at: "01:24", kind: "observed", text: "Read the reviews" },
    { at: "01:58", kind: "observed", text: "Checked the ingredients again" },
    { at: "02:10", kind: "asked", text: CONTEXTUAL_QUESTION },
    { at: "02:20", kind: "confirmed", text: "I couldn't find whether it's fragrance-free." },
    { at: "02:20", kind: "insight", text: "Possible reason: the fragrance-free information is hard to find. 9 of 40 sensitive-skin shoppers showed the same pattern." },
  ] as const,
} as const;

/** @deprecated Old name kept so existing imports keep working. */
export const SKIN_AND_CO = VELORA;
export type Velora = typeof VELORA;
export type SkinAndCo = Velora;
