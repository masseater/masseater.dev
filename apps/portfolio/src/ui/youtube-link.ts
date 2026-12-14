import { Icon } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { Html } from "effect/ui/html";
import { Play } from "lucide";

import { messages } from "#/messages.ts";

const watchUrl = (id: string): string =>
  `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;

/** @hime5 portfolio.youtube-link.thumbnail */
const THUMBNAIL = { width: "480", height: "360" } as const;

const thumbnailUrl = (id: string): string =>
  `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg`;

/** @stability experimental */
export const YouTubeLink = <Msg>({
  html,
  id,
  title,
}: Readonly<{ html: Html.H<Msg>; id: string; title: string }>): HtmlElement<Msg, "a"> => {
  const hint = messages.text("newTabHint");
  return html.a
    .class("group relative block aspect-video overflow-hidden rounded-lg bg-black")
    .attrs({ href: watchUrl(id), rel: "noopener noreferrer", target: "_blank" })
    .children(
      html.img.class("size-full object-cover transition group-hover:opacity-80").attrs({
        alt: "",
        decoding: "async",
        loading: "lazy",
        src: thumbnailUrl(id),
        ...THUMBNAIL,
      }),
      html.span
        .class(
          "absolute inset-x-0 top-0 bg-linear-to-b from-black/70 to-transparent p-3 text-sm text-white",
        )
        .children(verbatim(title), html.span.class("sr-only").children(hint)),
      html.span
        .class(
          "absolute top-1/2 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 -translate-y-1/2 text-white drop-shadow *:size-14 *:fill-white",
        )
        .children(Icon({ html, node: Play })),
    );
};
