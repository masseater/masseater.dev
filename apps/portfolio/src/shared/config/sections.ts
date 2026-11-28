import { portfolio } from "@masseater.dev/ui/portfolio";
import { Array as Arr, Option, Record as Rec, pipe } from "effect";

export const sections = [
  "projects",
  "blogs",
  "slog",
  "sloppedia",
  "nikogori",
  "ai-produced",
] as const;

export type Section = (typeof sections)[number];

export const sectionMeta = {
  projects: {
    title: portfolio.sections.projects,
    description: "作ったもの",
    titleTransition: "vt-category-projects",
  },
  blogs: {
    title: portfolio.sections.blogs,
    description: "まとまった文章",
    titleTransition: "vt-category-blogs",
  },
  slog: {
    title: portfolio.sections.slog,
    description: "AI が書いた文章",
    titleTransition: "vt-category-slog",
  },
  sloppedia: {
    title: portfolio.sections.sloppedia,
    description: "個人の百科事典もどき",
    titleTransition: "vt-category-sloppedia",
  },
  nikogori: {
    title: portfolio.sections.nikogori,
    description: "AI がコードだけで描いた絵",
    titleTransition: "vt-category-nikogori",
  },
  "ai-produced": {
    title: portfolio.sections["ai-produced"],
    description: "AI がコードだけで作った曲",
    titleTransition: "vt-category-ai-produced",
  },
} as const satisfies Record<
  Section,
  Readonly<{ title: string; description: string; titleTransition: string }>
>;

export const sectionPath = (section: Section): string => `/${section}`;

export const externalSectionUrl = (section: Section): Option.Option<string> =>
  Rec.get(portfolio.externalSections, section);

export const internalSections = pipe(
  sections,
  Arr.filter((section) => Option.isNone(externalSectionUrl(section))),
);
