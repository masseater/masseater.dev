import type { Child, Component } from "@masseater.dev/entry-markdown/effect-ui";
import { drawChildren } from "@masseater.dev/entry-markdown/effect-ui";
import { Option, pipe } from "effect";

import { hasArticle } from "#/article/articles.ts";
import { BASE_PATH } from "#/config/index.ts";

/**
 * @hime5 sloppedia.wiki-link.props
 * @stability experimental
 */
export type WikiLinkProps = Readonly<{ slug: string; hash?: string; children?: Child }>;

/** @hime5 sloppedia.wiki-link.missing */
const MISSING = "未作成の記事";

/** @stability experimental */
export const WikiLink: Component<WikiLinkProps> =
  ({ slug, hash, children }) =>
  (html) => {
    const content = drawChildren(html)(children);
    if (!hasArticle(slug)) {
      return [
        html.span
          .class("text-wiki-link-new")
          .attrs({ title: MISSING })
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
    return [html.a.attrs({ href }).children(...content)];
  };
