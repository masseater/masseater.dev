import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

import { TEXT } from "#/shared/ranking/index.ts";

/** @hime5 nimado.ranking-head.number-cell */
const NUMBER_CELL = "py-2 pl-2 text-right font-normal";

const numberHead = <Msg>(html: Html.H<Msg>, text: string): HtmlElement<Msg, "th"> =>
  html.th.attr("scope", "col").class(NUMBER_CELL).children(text);

/** @stability experimental */
export const RankingHead = <Msg>({
  html,
  youtube,
}: Readonly<{ html: Html.H<Msg>; youtube: boolean }>): HtmlElement<Msg, "thead"> =>
  html.thead
    .class("text-muted-foreground border-b text-left text-xs")
    .children(
      html.tr.children(
        html.th
          .attr("scope", "col")
          .class("w-12 py-2 pr-2 text-right font-normal")
          .children(TEXT.rank),
        html.th.attr("scope", "col").class("py-2 font-normal").children(TEXT.song),
        numberHead(html, TEXT.nico),
        youtube && numberHead(html, TEXT.youtube),
        youtube && numberHead(html, TEXT.gap),
      ),
    );
