export type Meta = Readonly<Record<string, string>>;

export type Head = Readonly<{
  meta: Meta[];
  links: Readonly<Record<string, string>>[];
  scripts: never[];
}>;

export type PageHeadSite = Readonly<{ name: string; url: string; titleSeparator: string }>;

export type PageType = "website" | "article";

export type PageHeadInput = Readonly<{
  title: string;
  description: string;
  path: string;
  type: PageType;
  extra: readonly Meta[];
}>;

export type PageHeads = Readonly<{
  pageTitle: (title: string) => string;
  pageHead: (input: PageHeadInput) => Head;
  notFoundHead: Head;
}>;

export const pageHeadsOf = ({ name, url, titleSeparator }: PageHeadSite): PageHeads => {
  const pageTitle = (title: string): string => `${title}${titleSeparator}${name}`;
  return {
    pageTitle,
    pageHead: ({ title, description, path, type, extra }) => {
      const canonical = new URL(path, url).href;
      return {
        meta: [
          { title: pageTitle(title) },
          { name: "description", content: description },
          { property: "og:title", content: pageTitle(title) },
          { property: "og:description", content: description },
          { property: "og:type", content: type },
          { property: "og:url", content: canonical },
          ...extra,
        ],
        links: [{ rel: "canonical", href: canonical }],
        scripts: [],
      };
    },
    notFoundHead: { meta: [{ title: pageTitle("Not Found") }], links: [], scripts: [] },
  };
};

export type RootHeadInput = Readonly<{
  name: string;
  description: string;
  stylesheet: string;
  extra: readonly Meta[];
}>;

export const rootHeadOf = ({
  name,
  description,
  stylesheet,
  extra,
}: RootHeadInput): Readonly<{ meta: Meta[]; links: Readonly<Record<string, string>>[] }> => ({
  meta: [
    { charSet: "utf8" },
    { name: "viewport", content: "width=device-width, initial-scale=1" },
    { title: name },
    { name: "description", content: description },
    { property: "og:site_name", content: name },
    ...extra,
  ],
  links: [
    { rel: "stylesheet", href: stylesheet },
    { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
    { rel: "icon", href: "/icon.svg", type: "image/svg+xml" },
  ],
});
