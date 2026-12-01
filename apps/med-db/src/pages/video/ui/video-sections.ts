import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr } from "effect";

import type { VideoDetail } from "#/entities/catalog/index.ts";
import { Setlist } from "#/entities/part/index.ts";
import { VideoList } from "#/entities/video/index.ts";
import { Titled, TitledWhenAny } from "#/shared/ui/index.ts";

const EMPTY = "このメドレーのセトリはまだ登録されていません。";
const SETLIST = "セトリ";
const QUOTED_BY = "このメドレーを引用しているメドレー";

/** @stability experimental */
export const SetlistSection = <Msg>(
  html: Html.H<Msg>,
  video: VideoDetail,
): HtmlElement<Msg, "section"> => {
  const content = Arr.match(video.parts, {
    onEmpty: () =>
      html.p
        .class("text-muted-foreground rounded-lg border border-dashed p-6 text-center")
        .children(EMPTY),
    onNonEmpty: (parts) => Setlist(html, { source: video, parts }),
  });
  return Titled(html, { title: SETLIST, count: video.parts.length }, content);
};

/** @stability experimental */
export const QuotedBySection = <Msg>(
  html: Html.H<Msg>,
  video: VideoDetail,
): readonly HtmlElement<Msg, "section">[] =>
  TitledWhenAny(html, {
    title: QUOTED_BY,
    items: video.quotedBy,
    content: (videos) => VideoList(html, { videos, describe: () => "" }),
  });
