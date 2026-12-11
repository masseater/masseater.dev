import { mapTree } from "@masseater.dev/entry-markdown/remark-tree";
import type { Transform } from "@masseater.dev/entry-markdown/remark-tree";
import { Array as Arr, Option, Result, String as Str, pipe } from "effect";
import type { Link, Root, RootContent } from "mdast";
import type { MdxJsxAttribute, MdxJsxTextElement } from "mdast-util-mdx-jsx";
import type { Plugin } from "unified";

/** @hime5 sloppedia.remark-wiki-link.base-url */
const BASE_URL = "https://sloppedia.invalid";

/** @hime5 sloppedia.remark-wiki-link.leading-slash */
const LEADING_SLASH = "/";

/** @hime5 sloppedia.remark-wiki-link.protocol-relative */
const PROTOCOL_RELATIVE = "//";

/** @hime5 sloppedia.remark-wiki-link.hash-prefix */
const HASH_PREFIX = "#";

/** @hime5 sloppedia.remark-wiki-link.slug-pattern */
const SLUG_PATTERN = /^[a-z0-9-]+$/u;

const attribute = (name: string, value: string): MdxJsxAttribute => ({
  type: "mdxJsxAttribute",
  name,
  value,
});

const parseWikiTarget = (
  rawUrl: string,
): Option.Option<Readonly<{ slug: string; hash: Option.Option<string> }>> => {
  if (!Str.startsWith(LEADING_SLASH)(rawUrl) || Str.startsWith(PROTOCOL_RELATIVE)(rawUrl)) {
    return Option.none();
  }
  return pipe(
    Result.try(() => new URL(rawUrl, BASE_URL)),
    Result.getSuccess,
    Option.filter((parsed) => parsed.search === ""),
    Option.flatMap((parsed) => {
      const slug = Str.slice(LEADING_SLASH.length)(parsed.pathname);
      if (!SLUG_PATTERN.test(slug)) {
        return Option.none();
      }
      const hash = pipe(
        Option.liftPredicate(parsed.hash, Str.startsWith(HASH_PREFIX)),
        Option.map(Str.slice(HASH_PREFIX.length)),
        Option.flatMap((encoded) =>
          pipe(
            Result.try(() => decodeURIComponent(encoded)),
            Result.getSuccess,
          ),
        ),
        Option.filter(Str.isNonEmpty),
      );
      return Option.some({ slug, hash });
    }),
  );
};

const wikiLinkOf: Transform<Link, Option.Option<MdxJsxTextElement>> = (link) =>
  pipe(
    parseWikiTarget(link.url),
    Option.map(({ slug, hash }) => ({
      type: "mdxJsxTextElement",
      name: "WikiLink",
      attributes: Arr.getSomes([
        Option.some(attribute("slug", slug)),
        pipe(
          hash,
          Option.map((value) => attribute("hash", value)),
        ),
      ]),
      children: link.children,
    })),
  );

const toWikiLink: Transform<RootContent, RootContent> = (node) =>
  pipe(
    Option.liftPredicate(node, (candidate): candidate is Link => candidate.type === "link"),
    Option.flatMap(wikiLinkOf),
    Option.getOrElse((): RootContent => node),
  );

export const remarkWikiLink: Plugin<[], Root> = () => mapTree(toWikiLink);
