import { site } from "#/shared/config/index.ts";

export type Meta = Readonly<Record<string, string>>;

export type Head = Readonly<{
  meta: Meta[];
  links: Readonly<Record<string, string>>[];
  scripts: never[];
}>;

export const NOINDEX: Meta = { name: "robots", content: "noindex" };

export const pageTitle = (title: string): string => `${title} - ${site.name}`;

export const absoluteUrl = (path: string): string => new URL(path, site.url).href;

export const pageHead = ({
  title,
  description,
  path,
  type,
  extra,
}: Readonly<{
  title: string;
  description: string;
  path: string;
  type: "website" | "article";
  extra: readonly Meta[];
}>): Head => {
  const url = absoluteUrl(path);
  return {
    meta: [
      { title: pageTitle(title) },
      { name: "description", content: description },
      { property: "og:title", content: pageTitle(title) },
      { property: "og:description", content: description },
      { property: "og:type", content: type },
      { property: "og:url", content: url },
      ...extra,
    ],
    links: [{ rel: "canonical", href: url }],
    scripts: [],
  };
};

export const notFoundHead: Head = {
  meta: [{ title: pageTitle("Not Found") }],
  links: [],
  scripts: [],
};
