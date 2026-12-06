const num = new Intl.NumberFormat("en-IN");
const formatters = new Map<string, Intl.NumberFormat>();

/** Money in the store's currency, no decimals: $1,234 for USD, ₹12,00,000 for INR. */
export function formatMoney(n: number, currency: string): string {
  let f = formatters.get(currency);
  if (!f) {
    f = new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", { style: "currency", currency, maximumFractionDigits: 0 });
    formatters.set(currency, f);
  }
  return f.format(Math.round(n));
}

/** The workspace currency: the sample store sells in US dollars, builders' own stores in rupees. */
export const currencyFor = (project: { isSample: boolean }) => (project.isSample ? "USD" : "INR");

/** ₹ with Indian digit grouping, no decimals: ₹12,00,000. */
export const formatInr = (n: number) => formatMoney(n, "INR");
export const formatNumber = (n: number) => num.format(n);
/** 1.8 → "1.8%"; null → "—". */
export const formatPct = (n: number | null | undefined, digits = 1) => (n == null ? "—" : `${Number(n.toFixed(digits))}%`);
