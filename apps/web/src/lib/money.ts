const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
const num = new Intl.NumberFormat("en-IN");

/** ₹ with Indian digit grouping, no decimals: ₹12,00,000. */
export const formatInr = (n: number) => inr.format(Math.round(n));
export const formatNumber = (n: number) => num.format(n);
/** 1.8 → "1.8%"; null → "—". */
export const formatPct = (n: number | null | undefined, digits = 1) => (n == null ? "—" : `${Number(n.toFixed(digits))}%`);
