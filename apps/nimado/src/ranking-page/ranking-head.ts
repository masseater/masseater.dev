import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { TEXT } from "#/ranking/index.ts";

/** @hime5 nimado.ranking-head.number-cell */
const NUMBER_CELL = "py-2 ps-2 text-end font-normal";

const numberHead = <Msg>(html: Html.H<Msg>, text: string): HtmlElement<Msg, "th"> =>
  html.th.attr("scope", "col").class(NUMBER_CELL).children(text);

/** @stability experimental */
export const RankingHead = <Msg>({
  html,
  youtube,
}: Readonly<{ html: Html.H<Msg>; youtube: boolean }>): HtmlElement<Msg, "thead"> => {
  const song = messages.text("song");
  const nico = messages.text("nico");
  const gap = messages.text("gap");
  return html.thead
    .class("text-muted-foreground border-b text-start text-xs")
    .children(
      html.tr.children(
        html.th
          .attr("scope", "col")
          .class("w-12 py-2 pe-2 text-end font-normal")
          .children(TEXT.rank),
        html.th.attr("scope", "col").class("py-2 font-normal").children(song),
        numberHead(html, nico),
        youtube && numberHead(html, TEXT.youtube),
        youtube && numberHead(html, gap),
      ),
    );
};
