import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr } from "effect";
import type { Html } from "effect/ui/html";

import type { VideoDetail } from "#/shared/catalog-views/index.ts";
import { Setlist } from "#/shared/part/index.ts";
import { Titled, TitledWhenAny } from "#/shared/ui/index.ts";
import { VideoList } from "#/shared/video/index.ts";

/** @hime5 med-db.video-sections.empty */
const EMPTY = "このメドレーのセトリはまだ登録されていません。";

/** @hime5 med-db.video-sections.setlist */
const SETLIST = "セトリ";

/** @hime5 med-db.video-sections.quoted-by */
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
