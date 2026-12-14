import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { plain } from "@masseater.dev/plover";
import { Array as Arr, Option, Schema, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { sectionsOf } from "#/about/content.ts";
import type { AboutSection, Segment } from "#/about/content.ts";
import { AppRoute } from "#/config/index.ts";
import { messages } from "#/messages.ts";
import { ExternalLink } from "#/ui/index.ts";

const segmentNode = <Msg>(
  html: Html.H<Msg>,
  { text, href }: Segment,
): string | HtmlElement<Msg, "a"> =>
  Option.match(href, {
    onNone: () => text,
    onSome: (url) => ExternalLink({ html, href: url, text }),
  });

const paragraph = <Msg>(
  html: Html.H<Msg>,
  segments: readonly Segment[],
  index: number,
): HtmlElement<Msg, "p"> =>
  html.p.key(String(index)).children(
    pipe(
      segments,
      Arr.map((segment) => segmentNode(html, segment)),
    ),
  );

const section = <Msg>(
  html: Html.H<Msg>,
  { key, title, paragraphs }: AboutSection,
): HtmlElement<Msg, "section"> =>
  html.section
    .key(key)
    .class("flex flex-col gap-2")
    .children(
      html.h2.class("text-lg font-bold").children(title),
      pipe(
        paragraphs,
        Arr.map((segments, index) => paragraph(html, segments, index)),
      ),
    );

/** @hime5 nimado.about-page.ranking-route */
const RANKING_ROUTE = AppRoute.Ranking({ search: {} });

const aboutView = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "main"> => {
  const title = messages.text("aboutTitle");
  const back = messages.text("aboutBack");
  return html.main
    .class("mx-auto flex max-w-2xl flex-col gap-8 px-4 py-8 text-sm leading-relaxed")
    .children(
      html.header
        .class("flex items-baseline justify-between gap-4")
        .children(
          html.h1.class("text-2xl font-bold").children(title),
          RouteLink({ html, routes: AppRoute, route: RANKING_ROUTE })
            .class("text-muted-foreground underline")
            .children(back),
        ),
      pipe(
        sectionsOf(),
        Arr.map((entry) => section(html, entry)),
      ),
    );
};

/** @stability experimental */
export const AboutPage = plain("AboutPage", Schema.Struct({}), aboutView);
