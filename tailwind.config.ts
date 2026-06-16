import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx,js,jsx,mdx}"],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        // Semantic tokens (HSL via CSS vars)
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        "surface-1": "hsl(var(--surface-1))",
        "surface-2": "hsl(var(--surface-2))",
        card: "hsl(var(--card))",
        "card-foreground": "hsl(var(--card-foreground))",
        muted: "hsl(var(--muted))",
        "muted-foreground": "hsl(var(--muted-foreground))",
        border: "hsl(var(--border))",
        "border-strong": "hsl(var(--border-strong))",
        input: "hsl(var(--input))",
        brand: "hsl(var(--brand))",
        "brand-foreground": "hsl(var(--brand-foreground))",
        "brand-soft": "hsl(var(--brand-soft))",
        success: "hsl(var(--success))",
        warning: "hsl(var(--warning))",
        info: "hsl(var(--info))",

        // Legacy bg/line/ink (still used by Pipeline kanban colors)
        bg: {
          DEFAULT: "#0a0a0c",
          elevated: "#0f0f12",
          card: "#15151a",
          hover: "#1c1c22",
          input: "#1f1f25",
        },
        line: "#26262d",
        ink: {
          DEFAULT: "#FAFAFA",
          dim: "#A1A1A8",
          subtle: "#6B6B72",
        },

        // Stage tints — used by both kanbans. CSS vars so they re-skin in light mode.
        stage: {
          outbound: { bg: "var(--stage-outbound-bg)", fg: "var(--stage-outbound-fg)", chip: "var(--stage-outbound-chip)" },
          inbound: { bg: "var(--stage-inbound-bg)", fg: "var(--stage-inbound-fg)", chip: "var(--stage-inbound-chip)" },
          rapport: { bg: "var(--stage-rapport-bg)", fg: "var(--stage-rapport-fg)", chip: "var(--stage-rapport-chip)" },
          discovery: { bg: "var(--stage-discovery-bg)", fg: "var(--stage-discovery-fg)", chip: "var(--stage-discovery-chip)" },
          problem: { bg: "var(--stage-problem-bg)", fg: "var(--stage-problem-fg)", chip: "var(--stage-problem-chip)" },
          proposed: { bg: "var(--stage-proposed-bg)", fg: "var(--stage-proposed-fg)", chip: "var(--stage-proposed-chip)" },
          follow: { bg: "var(--stage-follow-bg)", fg: "var(--stage-follow-fg)", chip: "var(--stage-follow-chip)" },
          booked: { bg: "var(--stage-booked-bg)", fg: "var(--stage-booked-fg)", chip: "var(--stage-booked-chip)" },
          closed: { bg: "var(--stage-closed-bg)", fg: "var(--stage-closed-fg)", chip: "var(--stage-closed-chip)" },
          broke: { bg: "var(--stage-broke-bg)", fg: "var(--stage-broke-fg)", chip: "var(--stage-broke-chip)" },
        },
      },
      fontFamily: {
        sans: ["ui-sans-serif", "-apple-system", "BlinkMacSystemFont", "Segoe UI", "Inter", "sans-serif"],
        mono: ["ui-monospace", "SFMono-Regular", "Menlo", "Monaco", "monospace"],
      },
      backgroundImage: {
        "grid":
          "linear-gradient(hsl(var(--border)/0.5) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--border)/0.5) 1px, transparent 1px)",
        "grid-fade":
          "radial-gradient(ellipse at top, transparent 30%, hsl(var(--background)) 70%)",
      },
      backgroundSize: {
        grid: "32px 32px",
      },
      boxShadow: {
        subtle: "0 1px 0 hsl(var(--border)/0.5), 0 0 0 1px hsl(var(--border)/0.1)",
      },
      borderRadius: {
        sm: "6px",
        DEFAULT: "8px",
        md: "10px",
        lg: "12px",
        xl: "16px",
        "2xl": "20px",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
export default config;
