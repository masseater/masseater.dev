import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, Schema, pipe } from "effect";
import { Html } from "effect/ui/html";

import { SECTIONS, TEXT, paragraphKey } from "#/pages/about/model/content.ts";
import type { AboutSection, Segment } from "#/pages/about/model/content.ts";
import { AppRoute } from "#/shared/config/index.ts";
import { ExternalLink } from "#/shared/ui/index.ts";

const segmentNode = <Msg>(
  html: Html.H<Msg>,
  { text, href }: Segment,
): string | HtmlElement<Msg, "a"> =>
  Option.match(Option.fromNullishOr(href), {
    onNone: () => text,
    onSome: (url) => ExternalLink({ html, href: url, text }),
  });

const paragraph = <Msg>(html: Html.H<Msg>, segments: readonly Segment[]): HtmlElement<Msg, "p"> =>
  html.p.key(paragraphKey(segments)).children(
    pipe(
      segments,
      Arr.map((segment) => segmentNode(html, segment)),
    ),
  );

const section = <Msg>(
  html: Html.H<Msg>,
  { title, paragraphs }: AboutSection,
): HtmlElement<Msg, "section"> =>
  html.section
    .key(title)
    .class("flex flex-col gap-2")
    .children(
      html.h2.class("text-lg font-bold").children(title),
      pipe(
        paragraphs,
        Arr.map((segments) => paragraph(html, segments)),
      ),
    );

const RANKING_ROUTE = AppRoute.Ranking({ search: {} });

const aboutView = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> =>
  html.main
    .class("mx-auto flex max-w-2xl flex-col gap-8 px-4 py-8 text-sm leading-relaxed")
    .children(
      html.header
        .class("flex items-baseline justify-between gap-4")
        .children(
          html.h1.class("text-2xl font-bold").children(TEXT.title),
          RouteLink({ html, routes: AppRoute, route: RANKING_ROUTE })
            .class("text-muted-foreground underline")
            .children(TEXT.back),
        ),
      pipe(
        SECTIONS,
        Arr.map((entry) => section(html, entry)),
      ),
    );

/** @stability experimental */
export const AboutPage = Html.component({
  name: "AboutPage",
  model: Schema.Struct({}),
  message: Schema.Never,
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: aboutView,
});
