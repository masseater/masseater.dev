import { mapTree } from "@masseater.dev/entry-markdown/remark-tree";
import type { Transform } from "@masseater.dev/entry-markdown/remark-tree";
import { groupsOf } from "@r_masseater/node-repo/text";
import { Array as Arr, Option, pipe } from "effect";
import type { Link, Root, RootContent } from "mdast";
import type { MdxJsxAttribute, MdxJsxTextElement } from "mdast-util-mdx-jsx";
import type { Plugin } from "unified";

/** @hime5 sloppedia.remark-wiki-link.article-url */
const ARTICLE_URL = /^\/(?<slug>[a-z0-9-]+)(?:#(?<hash>.+))?$/u;

const attribute = (name: string, value: string): MdxJsxAttribute => ({
  type: "mdxJsxAttribute",
  name,
  value,
});

const wikiLinkOf: Transform<Link, Option.Option<MdxJsxTextElement>> = (link) =>
  pipe(
    link.url,
    groupsOf(ARTICLE_URL),
    Option.flatMap(({ slug, hash }) =>
      Option.map(Option.fromUndefinedOr(slug), (found) => ({ slug: found, hash })),
    ),
    Option.map(({ slug, hash }) => ({
      type: "mdxJsxTextElement",
      name: "WikiLink",
      attributes: Arr.getSomes([
        Option.some(attribute("slug", slug)),
        Option.map(Option.fromUndefinedOr(hash), (value) => attribute("hash", value)),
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
