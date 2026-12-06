/**
 * Skin & Co.: the one fictional store behind the landing page, the guided tour
 * and every seeded demo workspace. All of it is sample data. Change a figure
 * here and every surface follows; never copy these numbers into a component.
 */

export type ChannelKey = "instagram_ads" | "meta_ads" | "google_ads" | "organic_search" | "social" | "referral" | "email" | "direct" | "other";
export type ProblemKey = "skin_type" | "delivery" | "reviews" | "choice";
export type Rating = "low" | "medium" | "high";
export type MetricKey = "add_to_cart_rate" | "purchase_conversion" | "checkout_completion" | "task_completion";

export const SAMPLE_DATA_LABEL = "Sample store. All data is fictional.";
export const SIMULATED_RESULTS_LABEL = "Simulated results for the fictional Skin & Co. store, not real First Five customer performance.";

export interface DemoProduct {
  slug: string;
  name: string;
  priceInr: number;
  size: string;
  description: string;
  ingredients: string[];
  skinTypes: string[];
  rating: number;
  reviewCount: number;
  reviews: { author: string; rating: number; text: string }[];
}

const products: DemoProduct[] = [
  {
    slug: "vitamin-c-serum",
    name: "Vitamin C Brightening Serum",
    priceInr: 899,
    size: "30 ml",
    description: "A lightweight daily serum with 10% vitamin C that helps even out skin tone and boost glow.",
    ingredients: ["10% ethyl ascorbic acid (vitamin C)", "1% ferulic acid", "Vitamin E", "Hyaluronic acid"],
    skinTypes: ["Normal", "Dry", "Combination", "Sensitive (patch test first)"],
    rating: 4.3,
    reviewCount: 6,
    reviews: [
      { author: "Ananya", rating: 5, text: "My skin looks brighter after three weeks." },
      { author: "Rohan", rating: 4, text: "Absorbs quickly, no sticky feel." },
      { author: "Meera", rating: 4, text: "Nice texture. Wish the bottle was bigger." },
    ],
  },
  {
    slug: "niacinamide-serum",
    name: "Hydrating Niacinamide Serum",
    priceInr: 749,
    size: "30 ml",
    description: "5% niacinamide with panthenol to calm redness and support the skin barrier.",
    ingredients: ["5% niacinamide", "Panthenol", "Glycerin"],
    skinTypes: ["Oily", "Combination", "Sensitive"],
    rating: 4.5,
    reviewCount: 41,
    reviews: [{ author: "Kavya", rating: 5, text: "Gentle enough for my sensitive skin." }],
  },
  {
    slug: "gel-cleanser",
    name: "Gentle Gel Cleanser",
    priceInr: 449,
    size: "100 ml",
    description: "A soap-free cleanser that removes sunscreen and makeup without tightness.",
    ingredients: ["Coco-glucoside", "Aloe vera", "Glycerin"],
    skinTypes: ["All skin types"],
    rating: 4.4,
    reviewCount: 88,
    reviews: [{ author: "Arjun", rating: 4, text: "Does the job, no dryness." }],
  },
  {
    slug: "barrier-moisturiser",
    name: "Barrier Repair Moisturiser",
    priceInr: 649,
    size: "50 g",
    description: "Ceramides and squalane for a soft, comfortable finish morning and night.",
    ingredients: ["Ceramide NP", "Squalane", "Shea butter"],
    skinTypes: ["Dry", "Normal", "Sensitive"],
    rating: 4.6,
    reviewCount: 57,
    reviews: [{ author: "Sana", rating: 5, text: "Fixed my flaky patches in a week." }],
  },
  {
    slug: "mineral-sunscreen",
    name: "Mineral Sunscreen SPF 50",
    priceInr: 599,
    size: "50 g",
    description: "Zinc oxide sunscreen with no white cast on most skin tones.",
    ingredients: ["Zinc oxide", "Niacinamide", "Vitamin E"],
    skinTypes: ["All skin types"],
    rating: 4.2,
    reviewCount: 63,
    reviews: [{ author: "Dev", rating: 4, text: "Light, but needs a little blending." }],
  },
];

export interface DemoChannel {
  key: ChannelKey;
  label: string;
  visitors: number;
  orders: number;
  spendInr: number;
  /** Study sessions in the demo workspace that came from this channel. */
  sessions: number;
}

/** 30-day totals. Visitors and orders add up to STORE_METRICS. */
const channels: DemoChannel[] = [
  { key: "instagram_ads", label: "Instagram ads", visitors: 16_800, orders: 252, spendInr: 180_000, sessions: 112 },
  { key: "meta_ads", label: "Meta ads", visitors: 7_200, orders: 108, spendInr: 90_000, sessions: 48 },
  { key: "google_ads", label: "Google Ads", visitors: 9_600, orders: 211, spendInr: 120_000, sessions: 64 },
  { key: "organic_search", label: "Organic search", visitors: 8_400, orders: 202, spendInr: 0, sessions: 56 },
  { key: "referral", label: "Referrals", visitors: 3_600, orders: 61, spendInr: 0, sessions: 24 },
  { key: "direct", label: "Direct", visitors: 2_400, orders: 30, spendInr: 0, sessions: 16 },
];

const AOV_INR = 1_050;
const visitors = channels.reduce((n, c) => n + c.visitors, 0);
const orders = channels.reduce((n, c) => n + c.orders, 0);

export const STORE_METRICS = {
  periodDays: 30,
  visitors,
  orders,
  /** Percent, e.g. 1.8 */
  conversionPct: Math.round((orders / visitors) * 10_000) / 100,
  aovInr: AOV_INR,
  revenueInr: orders * AOV_INR,
} as const;

export interface DemoProblem {
  key: ProblemKey;
  title: string;
  /** Customer-facing summary of the recurring problem. */
  summary: string;
  /** Step of the journey where it shows up. */
  step: string;
  affectedSessions: number;
  /** Of the affected sessions, how many still completed a purchase. */
  completedAnyway: number;
  quotes: string[];
  evidenceStrength: "inconclusive" | "limited" | "supported";
}

const problems: DemoProblem[] = [
  {
    key: "skin_type",
    title: "Customers aren't sure which skin types the product suits",
    summary: "Shoppers like the serum but can't tell whether it is right for their skin, so they leave to check elsewhere.",
    step: "Product page",
    affectedSessions: 142,
    completedAnyway: 20,
    quotes: [
      "Is it safe for sensitive skin?",
      "Can I use this on dry skin?",
      "I can't find my skin type.",
      "Will this cause irritation?",
      "I'm not sure if this suits sensitive skin.",
      "Does it work for oily skin too?",
    ],
    evidenceStrength: "supported",
  },
  {
    key: "delivery",
    title: "Delivery charges are a surprise at checkout",
    summary: "The ₹79 delivery charge only appears at checkout, and some shoppers stop there.",
    step: "Checkout",
    affectedSessions: 61,
    completedAnyway: 10,
    quotes: ["Why is delivery so expensive?", "I didn't know there was a delivery fee.", "₹79 for delivery on a ₹899 order?"],
    evidenceStrength: "supported",
  },
  {
    key: "reviews",
    title: "Too few helpful reviews on the serum",
    summary: "The serum has only six reviews and none mention skin type, so shoppers aren't convinced.",
    step: "Product page",
    affectedSessions: 38,
    completedAnyway: 8,
    quotes: ["Only six reviews?", "I want to hear from someone with skin like mine.", "Are these reviews real?"],
    evidenceStrength: "limited",
  },
  {
    key: "choice",
    title: "Hard to choose between the two serums",
    summary: "Shoppers can't tell the vitamin C and niacinamide serums apart and give up choosing.",
    step: "Product list",
    affectedSessions: 27,
    completedAnyway: 6,
    quotes: ["Which product should I choose?", "What's the difference between these two serums?", "Can I use both together?"],
    evidenceStrength: "limited",
  },
];

/** Sessions with no reported problem; all of them completed the task. */
const SESSIONS_WITHOUT_PROBLEM = 52;

export interface DemoOpportunity {
  key: string;
  problem: ProblemKey;
  title: string;
  suggestion: string;
  impact: Rating;
  effort: Rating;
  status: "open" | "planned" | "testing" | "fixed" | "dismissed";
  learning: string | null;
}

const opportunities: DemoOpportunity[] = [
  {
    key: "opp_skin_type",
    problem: "skin_type",
    title: "Make skin-type information clearer",
    suggestion: "Add a short 'Suits these skin types' section with a sensitive-skin note right next to Add to Bag.",
    impact: "high",
    effort: "low",
    status: "fixed",
    learning: "Showing skin types near Add to Bag lifted add-to-cart and purchases. Shipped to all shoppers.",
  },
  {
    key: "opp_delivery",
    problem: "delivery",
    title: "Show delivery costs earlier",
    suggestion: "Show the delivery charge and the free-delivery threshold on the product page and in the cart.",
    impact: "high",
    effort: "low",
    status: "open",
    learning: "Showing the charge on the product page alone made no clear difference. Next: test a free-delivery threshold message in the cart.",
  },
  {
    key: "opp_reviews",
    problem: "reviews",
    title: "Add more helpful product reviews",
    suggestion: "Ask recent buyers for reviews and let shoppers filter reviews by skin type.",
    impact: "medium",
    effort: "medium",
    status: "open",
    learning: null,
  },
  {
    key: "opp_choice",
    problem: "choice",
    title: "Make it easier to find the right product",
    suggestion: "Add a simple comparison of the two serums on both product pages.",
    impact: "medium",
    effort: "high",
    status: "open",
    learning: "A product-finder pop-up on arrival lowered purchases. Try an in-page comparison instead.",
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
  /** Days before seeding that it started and finished. */
  startedDaysAgo: number;
  completedDaysAgo: number;
  decision: "ship" | "do_not_ship" | "retest";
  learning: string;
  variants: {
    key: "original" | "variant";
    name: string;
    description: string;
    results: Partial<Record<MetricKey, DemoVariantResult>>;
  }[];
}

const experiments: DemoExperiment[] = [
  {
    key: "exp_skin_type",
    opportunity: "opp_skin_type",
    name: "Skin types next to Add to Bag",
    hypothesis:
      "If we show which skin types the serum suits right next to Add to Bag, then more shoppers will add it to their cart because 142 sessions showed shoppers leaving unsure whether it suits their skin.",
    changeDescription: "Add a 'Suits these skin types' block with a sensitive-skin patch-test note beside the Add to Bag button.",
    primaryMetric: "add_to_cart_rate",
    secondaryMetrics: ["purchase_conversion"],
    minSamplePerVariant: 5_000,
    startedDaysAgo: 44,
    completedDaysAgo: 30,
    decision: "ship",
    learning: "Showing skin types near Add to Bag lifted add-to-cart and purchases. Shipped to all shoppers.",
    variants: [
      {
        key: "original",
        name: "Original",
        description: "Skin types are listed only inside the Details tab.",
        results: { add_to_cart_rate: { visitors: 12_000, conversions: 888 }, purchase_conversion: { visitors: 12_000, conversions: 216 } },
      },
      {
        key: "variant",
        name: "Skin types near Add to Bag",
        description: "A visible skin-type block beside the Add to Bag button.",
        results: { add_to_cart_rate: { visitors: 12_000, conversions: 1_068 }, purchase_conversion: { visitors: 12_000, conversions: 276 } },
      },
    ],
  },
  {
    key: "exp_delivery",
    opportunity: "opp_delivery",
    name: "Delivery charge on the product page",
    hypothesis:
      "If we show the ₹79 delivery charge on the product page, then more shoppers will complete their purchase because 61 sessions stopped at checkout when the charge appeared.",
    changeDescription: "Show 'Delivery ₹79, free above ₹999' under the price on the product page.",
    primaryMetric: "purchase_conversion",
    secondaryMetrics: ["checkout_completion"],
    minSamplePerVariant: 5_000,
    startedDaysAgo: 26,
    completedDaysAgo: 12,
    decision: "retest",
    learning: "Showing the charge on the product page alone made no clear difference. Next: test a free-delivery threshold message in the cart.",
    variants: [
      { key: "original", name: "Original", description: "Delivery charge appears only at checkout.", results: { purchase_conversion: { visitors: 8_000, conversions: 144 } } },
      { key: "variant", name: "Charge on product page", description: "Delivery charge and threshold shown under the price.", results: { purchase_conversion: { visitors: 8_000, conversions: 152 } } },
    ],
  },
  {
    key: "exp_finder",
    opportunity: "opp_choice",
    name: "Product-finder pop-up on arrival",
    hypothesis:
      "If we ask shoppers two questions about their skin when they arrive, then more will buy because 27 sessions gave up choosing between the serums.",
    changeDescription: "Show a two-question product finder as a pop-up on the first page view.",
    primaryMetric: "purchase_conversion",
    secondaryMetrics: [],
    minSamplePerVariant: 5_000,
    startedDaysAgo: 20,
    completedDaysAgo: 6,
    decision: "do_not_ship",
    learning: "A product-finder pop-up on arrival lowered purchases. Try an in-page comparison instead.",
    variants: [
      { key: "original", name: "Original", description: "No pop-up.", results: { purchase_conversion: { visitors: 10_000, conversions: 180 } } },
      { key: "variant", name: "Finder pop-up", description: "Two-question pop-up on arrival.", results: { purchase_conversion: { visitors: 10_000, conversions: 130 } } },
    ],
  },
];

// ───────────────────────────── Study sessions ─────────────────────────────

export const DEMO_STUDY = {
  name: "Find a serum for your skin and buy it",
  task: "You are looking for a serum that suits your skin. Find one you like and buy it.",
  startPath: "/",
  goalPagePath: "/order/confirmed",
  timeLimitSeconds: 600,
  milestones: [
    { label: "Product page", type: "page_reached" as const, target: "/products/vitamin-c-serum" },
    { label: "Cart", type: "page_reached" as const, target: "/cart" },
    { label: "Checkout", type: "page_reached" as const, target: "/checkout" },
  ],
  inTaskQuestion: "Is anything stopping you from buying?",
};

export interface DemoSessionEvent {
  name: "ff_page_viewed" | "ff_element_clicked" | "ff_goal_reached" | "ff_prompt_shown" | "ff_prompt_answered";
  offsetSec: number;
  path: string;
  elementKey?: string;
  label?: string;
  /** Prompt events: trigger, step index and (answered) the answer text. */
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
  /** Hours before seeding that the session started. */
  startedHoursAgo: number;
  durationSec: number;
  events: DemoSessionEvent[];
  /** Post-task answer, when the shopper gave one. */
  feedback: string | null;
}

const SOURCE_BY_CHANNEL: Record<string, Pick<DemoSession, "utm" | "referrerDomain" | "hasGclid" | "hasFbclid">> = {
  instagram_ads: { utm: { source: "instagram", medium: "paid_social", campaign: "vitc_launch" }, referrerDomain: "instagram.com", hasGclid: false, hasFbclid: true },
  meta_ads: { utm: { source: "facebook", medium: "paid_social", campaign: "vitc_launch" }, referrerDomain: "facebook.com", hasGclid: false, hasFbclid: true },
  google_ads: { utm: { source: "google", medium: "cpc", campaign: "serum_search" }, referrerDomain: "google.com", hasGclid: true, hasFbclid: false },
  organic_search: { utm: null, referrerDomain: "google.com", hasGclid: false, hasFbclid: false },
  referral: { utm: { source: "glowjournal", medium: "referral", campaign: "creator_review" }, referrerDomain: "glowjournal.in", hasGclid: false, hasFbclid: false },
  direct: { utm: null, referrerDomain: null, hasGclid: false, hasFbclid: false },
};

/** Small deterministic generator so every seed and every surface sees the same sessions. */
function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1_664_525 + 1_013_904_223) >>> 0;
    return s / 2 ** 32;
  };
}

const PRODUCT_PATH = "/products/vitamin-c-serum";

function buildSessions(): DemoSession[] {
  const rand = rng(20261205);
  // One slot per session: which problem (or none) and whether it completed.
  const slots: { problem: ProblemKey | null; completed: boolean }[] = [];
  for (const p of problems) {
    for (let i = 0; i < p.affectedSessions; i++) slots.push({ problem: p.key, completed: i < p.completedAnyway });
  }
  for (let i = 0; i < SESSIONS_WITHOUT_PROBLEM; i++) slots.push({ problem: null, completed: true });
  // Deterministic shuffle, then deal channels in proportion.
  for (let i = slots.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [slots[i], slots[j]] = [slots[j]!, slots[i]!];
  }
  const channelDeck: ChannelKey[] = channels.flatMap((c) => Array.from({ length: c.sessions }, () => c.key));
  const quoteUse: Record<string, number> = {};

  return slots.map((slot, index) => {
    const channel = channelDeck[index]!;
    const problem = slot.problem ? problems.find((p) => p.key === slot.problem)! : null;
    let quote: string | null = null;
    if (problem) {
      const n = quoteUse[problem.key] ?? 0;
      quoteUse[problem.key] = n + 1;
      quote = problem.quotes[n % problem.quotes.length]!;
    }
    const events: DemoSessionEvent[] = [{ name: "ff_page_viewed", offsetSec: 0, path: "/" }];
    let t = 6 + Math.floor(rand() * 20);
    if (problem?.key === "choice") {
      events.push({ name: "ff_page_viewed", offsetSec: t, path: "/products" });
      t += 40 + Math.floor(rand() * 40);
      events.push({ name: "ff_page_viewed", offsetSec: t, path: "/products/niacinamide-serum" });
      t += 30;
    }
    events.push({ name: "ff_page_viewed", offsetSec: t, path: PRODUCT_PATH });
    t += 30 + Math.floor(rand() * 30);
    events.push({ name: "ff_element_clicked", offsetSec: t, path: PRODUCT_PATH, elementKey: "tab-ingredients", label: "Ingredients" });
    t += 40 + Math.floor(rand() * 60);
    events.push({ name: "ff_element_clicked", offsetSec: t, path: PRODUCT_PATH, elementKey: "tab-reviews", label: "Reviews" });
    if (problem && problem.key !== "delivery") {
      t += 15;
      events.push({ name: "ff_element_clicked", offsetSec: t, path: PRODUCT_PATH, elementKey: "tab-details", label: "Details" });
      t += 20;
      events.push({ name: "ff_prompt_shown", offsetSec: t, path: PRODUCT_PATH, prompt: { trigger: "back_and_forth", stepIndex: 1 } });
      t += 12;
      events.push({ name: "ff_prompt_answered", offsetSec: t, path: PRODUCT_PATH, prompt: { trigger: "back_and_forth", stepIndex: 1, answer: quote! } });
    }
    const reachesCart = slot.completed || problem?.key === "delivery";
    if (reachesCart) {
      t += 10;
      events.push({ name: "ff_element_clicked", offsetSec: t, path: PRODUCT_PATH, elementKey: "add-to-bag", label: "Add to Bag" });
      t += 5;
      events.push({ name: "ff_page_viewed", offsetSec: t, path: "/cart" });
      t += 25;
      events.push({ name: "ff_page_viewed", offsetSec: t, path: "/checkout" });
      if (problem?.key === "delivery") {
        t += 30;
        events.push({ name: "ff_prompt_shown", offsetSec: t, path: "/checkout", prompt: { trigger: "stall", stepIndex: 3 } });
        t += 10;
        events.push({ name: "ff_prompt_answered", offsetSec: t, path: "/checkout", prompt: { trigger: "stall", stepIndex: 3, answer: quote! } });
      }
    }
    if (slot.completed) {
      t += 45 + Math.floor(rand() * 30);
      events.push({ name: "ff_page_viewed", offsetSec: t, path: "/order/confirmed" });
      events.push({ name: "ff_goal_reached", offsetSec: t, path: "/order/confirmed" });
    }
    const durationSec = t + 5;
    return {
      index,
      label: `Shopper ${String(index + 1).padStart(3, "0")}`,
      channel,
      ...SOURCE_BY_CHANNEL[channel]!,
      problem: problem?.key ?? null,
      completed: slot.completed,
      startedHoursAgo: 2 + Math.floor((index / slots.length) * 24 * 28) + Math.floor(rand() * 6),
      durationSec,
      events,
      feedback: quote,
    };
  });
}

const sessions = buildSessions();

/** Daily channel rows for the 30-day period; each channel's days sum to its totals. */
export interface DemoChannelDay {
  dayOffset: number;
  channel: ChannelKey;
  visitors: number;
  orders: number;
  revenueInr: number;
  spendInr: number;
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
    const s = splitEven(c.spendInr, STORE_METRICS.periodDays, rand);
    for (let d = 0; d < STORE_METRICS.periodDays; d++) {
      rows.push({ dayOffset: STORE_METRICS.periodDays - d, channel: c.key, visitors: v[d]!, orders: o[d]!, revenueInr: o[d]! * AOV_INR, spendInr: s[d]! });
    }
  }
  return rows;
}

export const SKIN_AND_CO = {
  name: "Skin & Co.",
  tagline: "Clean, effective skincare for Indian skin.",
  websiteUrl: "https://skinandco.example",
  currency: "INR",
  delivery: { chargeInr: 79, freeAboveInr: 999 },
  products,
  heroProduct: products[0]!,
  channels,
  channelDays: buildChannelDays(),
  problems,
  mainProblem: problems[0]!,
  opportunities,
  experiments,
  headlineExperiment: experiments[0]!,
  study: DEMO_STUDY,
  sessions,
  report: {
    title: "Why shoppers leave the vitamin C serum without buying",
    summary:
      "Most shoppers who left were interested in the serum. The biggest recurring problem is that they can't tell whether it suits their skin type. Delivery charges at checkout and thin reviews come next.",
  },
  /** The scripted journey used on the landing page and in the tour (one representative shopper). */
  storyJourney: [
    { at: "00:00", kind: "observed", text: "Arrived from an Instagram ad" },
    { at: "00:48", kind: "observed", text: "Opened the ingredients" },
    { at: "02:14", kind: "observed", text: "Went back and forth between product details and reviews" },
    { at: "02:35", kind: "asked", text: "Is anything stopping you from buying?" },
    { at: "02:41", kind: "confirmed", text: "I'm not sure if this suits sensitive skin." },
    { at: "02:41", kind: "insight", text: "The customer is interested in the product but isn't sure whether it's right for their skin." },
  ] as const,
} as const;

export type SkinAndCo = typeof SKIN_AND_CO;
