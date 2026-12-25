export type ThemeKey = "emerald" | "purple" | "gold" | "rose";

export interface ArtistThemeConfig {
  key: ThemeKey;
  label: string;
  hex: string;
  radialCss: string;
  bgGradient: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
  buttonBg: string;
  buttonHover: string;
  ringColor: string;
}

export const ARTIST_THEMES: Record<ThemeKey, ArtistThemeConfig> = {
  emerald: {
    key: "emerald",
    label: "אמרלד (Spotify Vibe)",
    hex: "#10b981",
    radialCss:
      "radial-gradient(circle at top, rgba(16, 185, 129, 0.28) 0%, #09090b 55%, #000000 100%)",
    bgGradient: "from-emerald-950/40 via-zinc-950 to-black",
    badgeBg: "bg-emerald-500/15",
    badgeText: "text-emerald-400",
    badgeBorder: "border-emerald-500/30",
    buttonBg: "bg-emerald-500",
    buttonHover: "hover:bg-emerald-400",
    ringColor: "ring-emerald-500/40",
  },
  purple: {
    key: "purple",
    label: "סגול ניאון (Electronic)",
    hex: "#a855f7",
    radialCss:
      "radial-gradient(circle at top, rgba(168, 85, 247, 0.32) 0%, #09090b 55%, #000000 100%)",
    bgGradient: "from-purple-950/50 via-zinc-950 to-black",
    badgeBg: "bg-purple-500/15",
    badgeText: "text-purple-300",
    badgeBorder: "border-purple-500/30",
    buttonBg: "bg-purple-500",
    buttonHover: "hover:bg-purple-400",
    ringColor: "ring-purple-500/40",
  },
  gold: {
    key: "gold",
    label: "זהב יוקרתי (VIP)",
    hex: "#f59e0b",
    radialCss:
      "radial-gradient(circle at top, rgba(245, 158, 11, 0.28) 0%, #09090b 55%, #000000 100%)",
    bgGradient: "from-amber-950/40 via-zinc-950 to-black",
    badgeBg: "bg-amber-500/15",
    badgeText: "text-amber-300",
    badgeBorder: "border-amber-500/30",
    buttonBg: "bg-amber-500",
    buttonHover: "hover:bg-amber-400",
    ringColor: "ring-amber-500/40",
  },
  rose: {
    key: "rose",
    label: "רוז-קורל (Pop / Indie)",
    hex: "#f43f5e",
    radialCss:
      "radial-gradient(circle at top, rgba(244, 63, 94, 0.30) 0%, #09090b 55%, #000000 100%)",
    bgGradient: "from-rose-950/40 via-zinc-950 to-black",
    badgeBg: "bg-rose-500/15",
    badgeText: "text-rose-300",
    badgeBorder: "border-rose-500/30",
    buttonBg: "bg-rose-500",
    buttonHover: "hover:bg-rose-400",
    ringColor: "ring-rose-500/40",
  },
};

export function getArtistTheme(themeKey?: string | null): ArtistThemeConfig {
  if (themeKey && themeKey in ARTIST_THEMES) {
    return ARTIST_THEMES[themeKey as ThemeKey];
  }
  return ARTIST_THEMES.emerald;
}
