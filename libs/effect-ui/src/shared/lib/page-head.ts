import { Head } from "@effect/ui";
import { HtmlHead } from "@effect/ui/html";
import { Array as Arr, Option, Record as Rec, pipe } from "effect";

/** @stability experimental */
export type PageSite = Readonly<{ name: string; url: string; titleSeparator: string }>;

/** @stability experimental */
export type PageHeadInput = Readonly<{
  site: PageSite;
  title: string;
  description: string;
  path: string;
  type: "website" | "article";
  extra: readonly HtmlHead.Entry[];
}>;

const CONTENT = "content";

/** @stability experimental */
export const metaOf = (meta: Readonly<Record<string, string>>): readonly HtmlHead.Entry[] =>
  pipe(
    Option.all({ content: Rec.get(meta, CONTENT), property: Rec.get(meta, "property") }),
    Option.map(({ content, property }) => HtmlHead.meta({ property, content })),
    Option.orElse(() =>
      pipe(
        Option.all({ content: Rec.get(meta, CONTENT), name: Rec.get(meta, "name") }),
        Option.map(({ content, name }) => HtmlHead.meta({ name, content })),
      ),
    ),
    Option.toArray,
  );

/** @stability experimental */
export const pageTitleOf = ({ name, titleSeparator }: PageSite, title: string): string =>
  `${title}${titleSeparator}${name}`;

/** @stability experimental */
export const pageHead = ({
  site,
  title,
  description,
  path,
  type,
  extra,
}: PageHeadInput): readonly HtmlHead.Entry[] => {
  const shown = pageTitleOf(site, title);
  const canonical = `${site.url}${path}`;
  return Arr.appendAll(
    [
      Head.title(shown),
      HtmlHead.meta({ name: "description", content: description }),
      HtmlHead.meta({ property: "og:title", content: shown }),
      HtmlHead.meta({ property: "og:description", content: description }),
      HtmlHead.meta({ property: "og:type", content: type }),
      HtmlHead.meta({ property: "og:url", content: canonical }),
      HtmlHead.link({ rel: "canonical", href: canonical }),
    ],
    extra,
  );
};
