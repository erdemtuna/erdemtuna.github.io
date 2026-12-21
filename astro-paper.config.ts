import { defineAstroPaperConfig } from "./src/types/config";

export default defineAstroPaperConfig({
  site: {
    url: "https://erdemtuna.dev",
    title: "Erdem Tuna",
    description: "Personal writing and notes by Erdem Tuna.",
    author: "Erdem Tuna",
    profile: "https://github.com/erdemtuna",
    ogImage: "default-og.jpg",
    lang: "en",
    timezone: "UTC",
    dir: "ltr",
  },
  posts: {
    perPage: 4,
    perIndex: 4,
    scheduledPostMargin: 0,
  },
  features: {
    lightAndDarkMode: true,
    dynamicOgImage: true,
    showArchives: true,
    showBackButton: true,
    editPost: {
      enabled: false,
    },
    search: "pagefind",
  },
  socials: [
    { name: "github", url: "https://github.com/erdemtuna" },
    {
      name: "linkedin",
      url: "https://www.linkedin.com/in/erdem-tuna/",
      linkTitle: "Erdem Tuna on LinkedIn",
    },
  ],
  shareLinks: [],
  design: {
    light: {
      background: "#f8f7f3",
      foreground: "#141414",
      muted: "#5f5d58",
      accent: "#c8102e",
      accentForeground: "#ffffff",
      border: "#e3e0d8",
      wash: "#f6ecec",
    },
    dark: {
      background: "#121212",
      foreground: "#efede8",
      muted: "#a19f99",
      accent: "#ff6b6b",
      accentForeground: "#121212",
      border: "#2b2a28",
      wash: "#241818",
    },
    fonts: {
      heading: 'Georgia, "Times New Roman", serif',
      body: 'Georgia, "Times New Roman", serif',
      ui: '"Segoe UI", Arial, sans-serif',
      code: 'Consolas, "Courier New", monospace',
    },
    layout: {
      siteWidthRem: 54,
      readingWidthRem: 42,
      bodySizeRem: 1.1875,
      bodyLineHeight: 1.85,
    },
  },
  home: {
    eyebrow: "Personal writing and notes",
    heading: "Erdem Tuna",
    introduction: "A place for articles and notes.",
    featuredTitle: "Featured writing",
    recentTitle: "Recent writing",
    showFeatured: true,
    showRecent: true,
    featuredLimit: 1,
    showFeaturedCover: true,
    emptyTitle: "No posts yet",
    emptyDescription: "New writing will appear here when it is published.",
  },
});
