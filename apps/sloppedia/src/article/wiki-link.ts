import { drawChildren } from "@r_masseater/entry-markdown/effect-ui";
import { Link, Text, tones } from "@r_masseater/plover/ui";
import { Option, pipe } from "effect";

import { hasArticle } from "#/article/articles.ts";
import { BASE_PATH } from "#/config/index.ts";
import { messages } from "#/messages.ts";

import type { Child, Component } from "./markdown.ts";

/**
 * @hime5 sloppedia.wiki-link.props
 * @stability experimental
 */
export type WikiLinkProps = Readonly<{ slug: string; hash?: string; children?: Child }>;

/** @stability experimental */
export const WikiLink: Component<WikiLinkProps> =
  ({ slug, hash, children }) =>
  (html) => {
    const content = drawChildren(html)(children);
    if (!hasArticle(slug)) {
      return [
        Text(html.span, { tone: tones().destructive })
          .attrs({ title: messages.text("missing") })
          .children(...content),
      ];
    }
    const href = pipe(
      Option.fromUndefinedOr(hash),
      Option.match({
        onNone: () => `${BASE_PATH}/${slug}` as const,
        onSome: (anchor) => `${BASE_PATH}/${slug}#${anchor}` as const,
      }),
    );
    return [Link(html, { href, tone: tones().primary }).children(...content)];
  };
