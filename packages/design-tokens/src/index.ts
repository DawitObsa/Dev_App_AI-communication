export const DESIGN_TOKENS = {
  colors: {
    ink: "#162322",
    muted: "#6e7d79",
    softMuted: "#9ba8a4",
    line: "#e5e9e4",
    surface: "#ffffff",
    canvas: "#f7f9f5",
    mint: "#d8eee2",
    mintStrong: "#9bd9bd",
    green: "#1b725a",
    greenDeep: "#123e35",
    orange: "#e9ab6a",
    lavender: "#e4e1f8",
    success: "#6bb783",
    warning: "#d7c9aa",
  },
  spacing: {
    xs: 4,
    sm: 8,
    md: 12,
    lg: 16,
    xl: 24,
    section: 32,
  },
  radii: {
    sm: 7,
    md: 11,
    lg: 13,
    pill: 999,
  },
  typography: {
    body: 16,
    caption: 12,
    label: 10,
    title: 34,
  },
} as const;

export type DesignTokens = typeof DESIGN_TOKENS;
