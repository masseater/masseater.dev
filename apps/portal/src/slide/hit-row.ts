import { verbatim } from "@r_masseater/plover";
import { Link, Text, tones } from "@r_masseater/plover/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { excerpt, pageUrl } from "#/slide/slides.ts";
import type { HitValue } from "#/slide/slides.ts";
import { Row } from "#/ui/index.ts";

/** @stability experimental */
export const HitRow = <Msg>({
  html,
  hit,
}: Readonly<{ html: Html.H<Msg>; hit: HitValue }>): ReturnType<Html.H<Msg>["li"]["attr"]> => {
  const link = Link(html, { href: pageUrl(hit), external: true, tone: tones().primary });
  return Row({
    html,
    lead: messages.text("pageOf", { page: hit.page, pages: hit.pages }),
    children: [
      Text(link, { bold: true }).children(verbatim(hit.title)),
      Text(html.p, { size: "sm", quiet: true }).children(excerpt(hit.text)),
    ],
  }).key(`${hit.deck}#${String(hit.page)}`);
};
