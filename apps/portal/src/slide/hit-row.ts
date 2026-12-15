import { verbatim } from "@masseater.dev/plover";
import { Link, Text, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { excerpt, pageUrl } from "#/slide/slides.ts";
import type { HitValue } from "#/slide/slides.ts";
import { Row } from "#/ui/index.ts";

/** @stability experimental */
export const HitRow = <Msg>({
  html,
  hit,
}: Readonly<{ html: Html.H<Msg>; hit: HitValue }>): HtmlElement<Msg, "li"> => {
  const link = Link(html, { href: pageUrl(hit), tone: Tone.primary });
  return Row({
    html,
    lead: messages.text("pageOf", { page: hit.page, pages: hit.pages }),
    children: [
      Text(link, { bold: true }).children(verbatim(hit.title)),
      Text(html.p, { size: "sm", quiet: true }).children(excerpt(hit.text)),
    ],
  }).key(`${hit.deck}#${String(hit.page)}`);
};
