import { verbatim } from "@masseater.dev/plover";
import { Heading, Surface, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

import type { PersonDetail } from "#/catalog-views/index.ts";
import { Accent } from "#/theme.ts";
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
  Surface(html.header, { tone: "screen", padding: "lg", gap: "sm" }).children(
    Text(html.span, { tone: Accent.pink, size: "sm", bold: true }).children(
      messages.text("personKicker"),
    ),
    Heading(html, { level: 1, size: "xl" }).attr("translate", "no").children(verbatim(person.name)),
    aliasLine(html, person),
  );
