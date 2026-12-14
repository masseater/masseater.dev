import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { EntryMeta, EntryToc, entryTitleTransition, findLoadedBody, tocOf } from "#/entry/index.ts";
import type { Entry } from "#/entry/index.ts";

import { EntryProse } from "./entry-prose.ts";

const TitleBar = <Msg>({
  html,
  entry,
}: Readonly<{ html: Html.H<Msg>; entry: Entry }>): HtmlElement<Msg, "div"> =>
  html.div
    .attrs({ "aria-hidden": "true", "data-entry-title-bar": "" })
    .class(
      "entry-title-bar below-site-header bg-background/90 fixed inset-x-0 z-10 items-center border-b backdrop-blur-xl",
    )
    .children(
      html.p.class("font-display w-full truncate px-6 text-sm").children(verbatim(entry.title)),
    );

const Side = <Msg>({
  html,
  star,
}: Readonly<{ html: Html.H<Msg>; star: View.Content<Msg> }>): HtmlElement<Msg, "aside"> =>
  html.aside
    .class("hidden w-20 shrink-0 lg:block")
    .children(
      html.div
        .class("below-entry-title-bar sticky")
        .children(
          html.div
            .class(
              "text-foreground/60 font-display flex flex-col items-center gap-6 text-xs tracking-widest",
            )
            .children(star),
        ),
    );

const Header = <Msg>({
  html,
  entry,
}: Readonly<{ html: Html.H<Msg>; entry: Entry }>): HtmlElement<Msg, "header"> =>
  html.header.class("flex flex-col gap-6").children(
    html.h1
      .class(
        "vt-entry entry-title-timeline font-display self-start text-4xl leading-tight font-light text-balance sm:text-6xl",
      )
      .style({ viewTransitionName: entryTitleTransition(entry) })
      .children(verbatim(entry.title)),
    EntryMeta({ html, entry }),
  );

const tocView = <Msg>(html: Html.H<Msg>, entry: Entry): HtmlElement<Msg, "nav"> | null =>
  pipe(
    findLoadedBody(entry),
    Option.flatMap((body) => EntryToc({ html, headings: tocOf(body) })),
    Option.getOrNull,
  );

const Outline = <Msg>({
  html,
  entry,
}: Readonly<{ html: Html.H<Msg>; entry: Entry }>): HtmlElement<Msg, "aside"> =>
  html.aside
    .class("hidden w-56 shrink-0 lg:block")
    .children(
      html.div.class("below-entry-title-bar sticky overflow-y-auto").children(tocView(html, entry)),
    );

/** @stability experimental */
export const ArticlePage = <Msg>({
  html,
  entry,
  star,
}: Readonly<{ html: Html.H<Msg>; entry: Entry; star: View.Content<Msg> }>): HtmlElement<
  Msg,
  "article"
> =>
  html.article
    .class("entry-title-scope flex w-full justify-center gap-8")
    .attr("data-wide", "")
    .children(
      TitleBar({ html, entry }),
      Side({ html, star }),
      html.div
        .class("flex min-w-0 flex-1 flex-col gap-10")
        .children(Header({ html, entry }), EntryProse({ html, entry })),
      Outline({ html, entry }),
    );
