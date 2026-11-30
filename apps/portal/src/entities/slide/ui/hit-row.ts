import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";

import { excerpt, pageUrl } from "#/entities/slide/model/slides.ts";
import type { HitValue } from "#/entities/slide/model/slides.ts";
import { Row } from "#/shared/ui/index.ts";

/** @stability experimental */
export const HitRow = <Msg>({
  html,
  hit,
}: Readonly<{ html: Html.H<Msg>; hit: HitValue }>): HtmlElement<Msg, "li"> =>
  Row({
    html,
    lead: `${String(hit.page)} / ${String(hit.pages)}`,
    children: [
      html.a
        .class("text-link font-bold underline underline-offset-3")
        .attr("href", pageUrl(hit))
        .children(hit.title),
      html.p.class("text-muted-foreground text-sm leading-relaxed").children(excerpt(hit.text)),
    ],
  }).key(`${hit.deck}#${String(hit.page)}`);
