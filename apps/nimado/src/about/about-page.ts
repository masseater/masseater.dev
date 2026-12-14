import { plain } from "@masseater.dev/plover";
import { Heading, Link, Page, PageHeader, Section, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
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
  Text(html.p)
    .key(String(index))
    .children(
      pipe(
        segments,
        Arr.map((segment) => segmentNode(html, segment)),
      ),
    );

const section = <Msg>(
  html: Html.H<Msg>,
  { key, title, paragraphs }: AboutSection,
): HtmlElement<Msg, "section"> =>
  Section(html.section, { gap: "sm" })
    .key(key)
    .children(
      Heading(html, { level: 2 }).children(title),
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
  return Text(Page(html.main, { width: "md", gap: "xl", padding: "lg" }), { size: "sm" }).children(
    PageHeader(html, {
      title: [title],
      children: [Link(html, { href: AppRoute.print(RANKING_ROUTE), quiet: true }).children(back)],
    }),
    pipe(
      sectionsOf(),
      Arr.map((entry) => section(html, entry)),
    ),
  );
};

/** @stability experimental */
export const AboutPage = plain("AboutPage", Schema.Struct({}), aboutView);
