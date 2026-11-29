import { HtmlHead } from "@effect/ui/html";
import { Option } from "effect";

import { songOf } from "#/entities/song/index.ts";
import { notFoundHead, sitePageHead } from "#/shared/lib/index.ts";

import dawCss from "@masseater.dev/daw-view/styles.css?url";

/** @stability experimental */
export const songHead = (slug: string): readonly HtmlHead.Entry[] =>
  Option.match(songOf(slug), {
    onNone: () => notFoundHead,
    onSome: ({ title, description }) =>
      sitePageHead({
        title: Option.some(title),
        description,
        path: `/${slug}`,
        type: "article",
        extra: [HtmlHead.link({ rel: "stylesheet", href: dawCss })],
      }),
  });
