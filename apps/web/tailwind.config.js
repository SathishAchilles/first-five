/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        canvas: "#F6F4EF",
        surface: "#FFFFFF",
        ink: { DEFAULT: "#142B31", soft: "#3E5559", muted: "#5E6F73" },
        line: "#DFE8E4",
        accent: { DEFAULT: "#2F6B53", hover: "#255845", soft: "#E4ECE7", ink: "#24543F" },
        deep: { DEFAULT: "#102F25", hover: "#1B4536" },
        mint: { DEFAULT: "#E4ECE7", strong: "#D6E3DB", border: "#B7C8BE" },
        success: { DEFAULT: "#15803D", soft: "#ECFDF3" },
        warning: { DEFAULT: "#B45309", soft: "#FFF7E6" },
        danger: { DEFAULT: "#B42318", soft: "#FEF3F2" },
        // Conversion-optimisation brand. growth and amber are fills or large accents; use the *-ink shades for small text.
        forest: { DEFAULT: "#102F25", soft: "#1B4536" },
        growth: { DEFAULT: "#438369", ink: "#2F6B53" },
        ivory: "#F6F4EF",
        sage: { DEFAULT: "#B7C8BE", soft: "#E4ECE7" },
        amber: { DEFAULT: "#D69A64", soft: "#F7E9DA", ink: "#8A5A2B" },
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
