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
}: Readonly<{ html: Html.H<Msg>; youtube: boolean }>): HtmlElement<Msg, "thead"> => {
  const song = TableHead(html).children(messages.text("song"));
  const nico = numberHead(html, messages.text("nico"));
  const gap = youtube && numberHead(html, messages.text("gap"));
  return TableHeader(html).children(
    TableRow(html).children(
      numberHead(html, TEXT.rank),
      song,
      nico,
      youtube && numberHead(html, TEXT.youtube),
      gap,
    ),
  );
};
