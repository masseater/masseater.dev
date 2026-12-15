import type { Child, Component } from "@masseater.dev/entry-markdown/effect-ui";
import { drawChildren } from "@masseater.dev/entry-markdown/effect-ui";
import { Link, Text, Tone } from "@masseater.dev/plover/ui";
import { Option, pipe } from "effect";

import { hasArticle } from "#/article/articles.ts";
import { BASE_PATH } from "#/config/index.ts";
import { messages } from "#/messages.ts";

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
        Text(html.span, { tone: Tone.destructive })
          .attrs({ title: messages.text("missing") })
          .children(...content),
      ];
    }
    const href = pipe(
      Option.fromUndefinedOr(hash),
      Option.match({
        onNone: () => `${BASE_PATH}/${slug}`,
        onSome: (anchor) => `${BASE_PATH}/${slug}#${anchor}`,
      }),
    );
    return [Link(html, { href, tone: Tone.primary }).children(...content)];
  };
