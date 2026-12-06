// Public evidence used on the ecommerce landing page.
// Every quote is copied verbatim (including curly apostrophes) from the original post.
// Verification log and limitations: docs/research/evidence-ledger.md

export interface MerchantQuote {
  quote: string;
  context: string;
  source: string;
  url: string;
  date: string; // e.g. "May 2021"
  verified: boolean;
}

export const MERCHANT_QUOTES: MerchantQuote[] = [
  {
    quote: "I’m having a really tough time figuring out what’s wrong with my Shopify store funnel.",
    context:
      "Store owner running TikTok ads with solid traffic. Rerouted Add to Cart straight to checkout, then saw checkout visits but still zero purchases.",
    source: "Shopify Community",
    url: "https://community.shopify.com/t/getting-checkout-traffic-but-still-0-sales-desperately-need-insight/401913",
    date: "March 2025",
    verified: true,
  },
  {
    quote:
      "I’ve been spending a fair bit on Meta ads and I’m getting the traffic to the store, but I’m really struggling to turn that traffic into sales.",
    context:
      "UK streetwear store owner. CTR and visits look decent, conversions are not happening, and they ask what to focus on first.",
    source: "Shopify Community",
    url: "https://community.shopify.com/t/struggling-to-turn-meta-ads-traffic-into-sales/579580",
    date: "December 2025",
    verified: true,
  },
  {
    quote: "I am not sure what else I can do or what the reason is.",
    context:
      "Store owner after 2.5 months of ads: 200 to 300 visitors a day and only one sale outside family and friends.",
    source: "Shopify Community",
    url: "https://community.shopify.com/t/why-am-i-getting-traffic-but-no-sales-on-my-online-store/47055",
    date: "May 2021",
    verified: true,
  },
  {
    quote: "But, we got 60 added to cart and 0 sales until now.",
    context:
      "New store running Meta ads, about 100 visitors a day. They then removed the add to cart button to cut steps, without knowing if it would help.",
    source: "Shopify Community",
    url: "https://community.shopify.com/t/why-is-there-high-traffic-but-no-sales-on-our-e-commerce-site/309288",
    date: "March 2024",
    verified: true,
  },
];

export interface ShopperStat {
  value: string;
  label: string;
  base: string;
  source: string;
  url: string;
  year: string;
}

const BAYMARD_URL = "https://baymard.com/lists/cart-abandonment-rate";
const BAYMARD_SOURCE = "Baymard Institute, cart abandonment research";
// The page date (last updated 28 Oct 2026), not a survey year: Baymard does not state one on the public page.
const BAYMARD_YEAR = "Oct 2026";
const OTHER_REASONS_BASE =
  "US online shoppers who abandoned for a reason other than just browsing (Baymard excludes the just-browsing segment from this distribution)";

export const SHOPPER_STATS: { headline: ShopperStat; otherReasons: ShopperStat[] } = {
  headline: {
    value: "42%",
    label: "of US online shoppers have abandoned a cart because they were just browsing or not ready to buy",
    base: "US online shoppers in Baymard's latest quantitative study (sample size not published on the page)",
    source: BAYMARD_SOURCE,
    url: BAYMARD_URL,
    year: BAYMARD_YEAR,
  },
  otherReasons: [
    {
      value: "40%",
      label: "Extra costs too high (shipping, tax, fees)",
      base: OTHER_REASONS_BASE,
      source: BAYMARD_SOURCE,
      url: BAYMARD_URL,
      year: BAYMARD_YEAR,
    },
    {
      value: "20%",
      label: "Delivery was too slow",
      base: OTHER_REASONS_BASE,
      source: BAYMARD_SOURCE,
      url: BAYMARD_URL,
      year: BAYMARD_YEAR,
    },
    {
      value: "19%",
      label: "Didn't trust the site with their credit card information",
      base: OTHER_REASONS_BASE,
      source: BAYMARD_SOURCE,
      url: BAYMARD_URL,
      year: BAYMARD_YEAR,
    },
  ],
};
