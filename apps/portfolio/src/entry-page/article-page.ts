import { verbatim } from "@masseater.dev/plover";
import {
  Heading,
  Morph,
  Reading,
  ReadingAside,
  ReadingTitle,
  Stack,
  TitleBar,
} from "@masseater.dev/plover/ui";
import type { HeadingElement, HtmlElement } from "@masseater.dev/plover/ui";
import { Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { EntryMeta, EntryToc, entryTitleTransition, findLoadedBody, tocOf } from "#/entry/index.ts";
import type { Entry } from "#/entry/index.ts";

import { EntryProse } from "./entry-prose.ts";

const tocView = <Msg>(html: Html.H<Msg>, entry: Entry): HtmlElement<Msg, "nav"> | null =>
  pipe(
    findLoadedBody(entry),
    Option.flatMap((body) => EntryToc({ html, headings: tocOf(body) })),
    Option.getOrNull,
  );

/** @stability experimental */
export const ArticlePage = <Msg>({
  html,
  entry,
  star,
}: Readonly<{ html: Html.H<Msg>; entry: Entry; star: View.Content<Msg> }>): HtmlElement<
  Msg,
  "article"
> => {
  const heading = ReadingTitle<HeadingElement<Msg>>(Heading(html, { level: 1, size: "xl" }));
  const title = Morph<HeadingElement<Msg>>(heading, entryTitleTransition(entry), "text").children(
    verbatim(entry.title),
  );
  const header = Stack(html.header, { gap: "lg" }).children(title, EntryMeta({ html, entry }));
  return Reading(html.article).children(
    TitleBar(html.div).children(verbatim(entry.title)),
    ReadingAside(html.aside, { side: "start" }).children(star),
    Stack(html.div, { gap: "xl" }).children(header, EntryProse({ html, entry })),
    ReadingAside(html.aside, { side: "end" }).children(tocView(html, entry)),
  );
};
