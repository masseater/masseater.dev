import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { Html } from "effect/ui/html";

import type { PersonDetail } from "#/catalog-views/index.ts";
import { NameLine, messages } from "#/ui/index.ts";

const aliasLine = <Msg>(
  html: Html.H<Msg>,
  person: PersonDetail,
): readonly HtmlElement<Msg, "p">[] =>
  NameLine(html, person.aliases, (names) => messages.text("aliases", { names }));

/** @stability experimental */
export const PersonHeader = <Msg>(
  html: Html.H<Msg>,
  person: PersonDetail,
): HtmlElement<Msg, "header"> =>
  html.header
    .class("bg-screen flex flex-col items-start gap-3 rounded-xl border p-6")
    .children(
      html.span
        .class("text-comment-pink text-sm font-bold")
        .children(messages.text("personKicker")),
      html.h1
        .class("font-display text-3xl sm:text-4xl")
        .attr("translate", "no")
        .children(verbatim(person.name)),
      aliasLine(html, person),
    );
