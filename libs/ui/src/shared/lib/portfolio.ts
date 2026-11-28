import { Option, Record as Rec } from "effect";

const xUser = "r_masseater";

const externalSections: Readonly<Record<string, string>> = {
  sloppedia: "https://sloppedia.masseater.dev/",
  nikogori: "https://nikogori.masseater.dev/",
  "ai-produced": "https://ai-produced.masseater.dev/",
};

export const portfolio = {
  url: "https://masseater.dev",
  name: "masseater",
  xUser,
  links: [
    { label: "GitHub", href: "https://github.com/masseater" },
    { label: "X", href: `https://x.com/${xUser}` },
    { label: "Zenn", href: "https://zenn.dev/masseater" },
  ],
  sections: {
    projects: "Projects",
    blogs: "Blogs",
    slog: "Slog",
    sloppedia: "Sloppedia",
    nikogori: "Nikogori",
    "ai-produced": "AI Produced",
  },
  externalSections,
} as const;

export const sectionUrl = (category: string): string =>
  Option.getOrElse(
    Rec.get(portfolio.externalSections, category),
    () => `${portfolio.url}/${category}/`,
  );
