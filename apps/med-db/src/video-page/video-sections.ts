import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr } from "effect";
import type { Html } from "effect/ui/html";

import type { VideoDetail } from "#/catalog-views/index.ts";
import { messages } from "#/messages.ts";
import { Setlist } from "#/part/index.ts";
import { Titled, TitledWhenAny } from "#/ui/index.ts";
import { VideoList } from "#/video/index.ts";

/** @stability experimental */
export const SetlistSection = <Msg>(
  html: Html.H<Msg>,
  video: VideoDetail,
): HtmlElement<Msg, "section"> => {
  const content = Arr.match(video.parts, {
    onEmpty: () =>
      html.p
        .class("text-muted-foreground rounded-lg border border-dashed p-6 text-center")
        .children(messages.text("setlistEmpty")),
    onNonEmpty: (parts) => Setlist(html, { source: video, parts }),
  });
  return Titled(html, { title: messages.text("setlist"), count: video.parts.length }, content);
};

/** @stability experimental */
export const QuotedBySection = <Msg>(
  html: Html.H<Msg>,
  video: VideoDetail,
): readonly HtmlElement<Msg, "section">[] =>
  TitledWhenAny(html, {
    title: messages.text("quotedBy"),
    items: video.quotedBy,
    content: (videos) => VideoList(html, { videos, describe: () => verbatim("") }),
  });
