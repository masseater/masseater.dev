import { TableHead, TableHeader, TableRow } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { TEXT } from "#/ranking/index.ts";

const numberHead = <Msg>(html: Html.H<Msg>, text: string): HtmlElement<Msg, "th"> =>
  TableHead(html, { numeric: true }).children(text);

/** @stability experimental */
export const RankingHead = <Msg>({
  html,
  youtube,
}: Readonly<{ html: Html.H<Msg>; youtube: boolean }>): HtmlElement<Msg, "thead"> =>
  TableHeader(html).children(
    TableRow(html).children(
      numberHead(html, TEXT.rank),
      TableHead(html).children(messages.text("song")),
      numberHead(html, messages.text("nico")),
      youtube && numberHead(html, TEXT.youtube),
      youtube && numberHead(html, messages.text("gap")),
    ),
  );
