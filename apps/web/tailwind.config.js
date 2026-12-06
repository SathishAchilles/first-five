/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F2F0E7",
        surface: "#FFFFFF",
        ink: { DEFAULT: "#101713", soft: "#33423A", muted: "#56645C" },
        line: "#DFE8E4",
        accent: { DEFAULT: "#28523E", hover: "#1F4231", soft: "#E2EFE7", ink: "#1F4231" },
        deep: { DEFAULT: "#101713", hover: "#28523E" },
        mint: { DEFAULT: "#E2EFE7", strong: "#C9E8D5", border: "#91D3AC", bright: "#91D3AC" },
        success: { DEFAULT: "#15803D", soft: "#ECFDF3" },
        warning: { DEFAULT: "#B45309", soft: "#FFF7E6" },
        danger: { DEFAULT: "#B42318", soft: "#FEF3F2" },
        // Conversion-optimisation brand. growth and amber are fills or large accents; use the *-ink shades for small text.
        // First Five brand. Mint, slate and coral are fills or large accents; use the *-ink shades for small text.
        obsidian: { DEFAULT: "#101713", soft: "#1B2620" },
        forest: { DEFAULT: "#28523E", soft: "#1F4231" },
        growth: { DEFAULT: "#91D3AC", ink: "#28523E" },
        ivory: "#F2F0E7",
        slate: { DEFAULT: "#8E9B94", ink: "#56645C" },
        sage: { DEFAULT: "#C5CEC8", soft: "#E3E7E2" },
        amber: { DEFAULT: "#D9826B", soft: "#F6E2DA", ink: "#9A4630" },
        coral: { DEFAULT: "#D9826B", soft: "#F6E2DA", ink: "#9A4630" },
      },
      fontFamily: {
        sans: ["Inter Variable", "Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "Consolas", "monospace"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(20,43,49,0.04), 0 1px 3px rgba(20,43,49,0.05)",
        float: "0 24px 72px rgba(23,50,45,0.09)",
        soft: "0 14px 45px rgba(28,71,58,0.08)",
        cta: "0 8px 20px rgba(10,83,70,0.12)",
      },
      maxWidth: { content: "72rem" },
    },
  },
  plugins: [],
};
