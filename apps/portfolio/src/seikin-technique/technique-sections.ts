import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Cluster, Heading, Link, Section, Stack, Text } from "@masseater.dev/plover/ui";
import type { HeadingElement, HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { parseEffect } from "#/dance-effect/index.ts";
import { DanceCredit, DanceStage } from "#/dance-stage/index.ts";
import { messages } from "#/messages.ts";
import {
  ROOT,
  TechniqueExamples,
  articleTitles,
  blogPath,
  techniqueList,
  techniquePath,
} from "#/technique/index.ts";
import type { Origin, Technique } from "#/technique/index.ts";

/** @hime5 portfolio.technique-sections.previous */
const PREVIOUS = -1;

/** @hime5 portfolio.technique-sections.next */
const NEXT = 1;

/** @stability experimental */
export const TechniqueHeader = <Msg>({
  html,
  name,
}: Readonly<{ html: Html.H<Msg>; name: string }>): HtmlElement<Msg, "header"> =>
  Stack(html.header, { gap: "sm" }).children(
    Text(Link(html, { href: ROOT }), { size: "sm" }).children(messages.text("collectionTitle")),
    Heading(html, { level: 1, size: "xl" }).children(verbatim(name)),
  );

const noteOf = (source: string): LocalizedText => verbatim(parseEffect(source).note);

const Reproduction = <Msg>({
  html,
  technique,
  source,
}: Readonly<{ html: Html.H<Msg>; technique: Technique; source: string }>): HtmlElement<
  Msg,
  "div"
> =>
  Stack(html.div, { gap: "sm" }).children(
    DanceStage({
      html,
      slug: technique.slug,
      source,
      label: messages.text("danceStageLabel", { name: technique.name }),
    }),
    Text(html.p, { size: "sm" }).children(noteOf(source)),
  );

/** @stability experimental */
export const ReproductionSection = <Msg>({
  html,
  technique,
  source,
}: Readonly<{
  html: Html.H<Msg>;
  technique: Technique;
  source: Option.Option<string>;
}>): HtmlElement<Msg, "section"> => {
  const stage = pipe(
    source,
    Option.map((found) => Reproduction({ html, technique, source: found })),
    Option.getOrNull,
  );
  return Section(html.section, { gap: "md" }).children(
    Heading(html, { level: 2, size: "lg" }).children(messages.text("reproductionHeading")),
    stage,
    DanceCredit(html),
  );
};

/** @stability experimental */
export const ExamplesSection = <Msg>({
  html,
  technique,
}: Readonly<{ html: Html.H<Msg>; technique: Technique }>): HtmlElement<Msg, "section"> =>
  Section(html.section, { gap: "md" }).children(
    Heading(html, { level: 2, size: "lg" }).children(messages.text("examplesHeading")),
    TechniqueExamples({ html, examples: technique.examples }),
  );

const OriginView = <Msg>({
  html,
  origin,
}: Readonly<{ html: Html.H<Msg>; origin: Origin }>): HtmlElement<Msg, "section"> => {
  const heading = pipe(
    messages.rich("originFrom", { article: articleTitles[origin.article], group: origin.group }),
    Arr.map(({ text, tag }) =>
      Option.match(tag, {
        onNone: () => text,
        onSome: () => Link(html, { href: blogPath(origin.article) }).children(text),
      }),
    ),
  );
  const paragraphs = pipe(
    origin.summary,
    Arr.map((paragraph) => Text(html.p.key(paragraph)).children(verbatim(paragraph))),
  );
  return Section(html.section.key(`${origin.article}-${origin.name}`), { gap: "sm" }).children(
    Text<HeadingElement<Msg>>(Heading(html, { level: 2, size: "xs" }), { quiet: true }).children(
      ...heading,
    ),
    ...paragraphs,
  );
};

/** @stability experimental */
export const OriginList = <Msg>({
  html,
  origins,
}: Readonly<{ html: Html.H<Msg>; origins: readonly Origin[] }>): HtmlElement<Msg, "div"> =>
  Stack(html.div, { gap: "xl" }).children(
    pipe(
      origins,
      Arr.map((origin) => OriginView({ html, origin })),
    ),
  );

const neighbor = (slug: string, offset: number): Option.Option<Technique> =>
  pipe(
    techniqueList,
    Arr.findFirstIndex((technique) => technique.slug === slug),
    Option.flatMap((index) => Arr.get(techniqueList, index + offset)),
  );

const PagerLink = <Msg>({
  html,
  technique,
  label,
}: Readonly<{
  html: Html.H<Msg>;
  technique: Option.Option<Technique>;
  label: LocalizedText;
}>): HtmlElement<Msg, "div"> => {
  const link = pipe(
    technique,
    Option.map(({ slug, name }) =>
      Stack(Link(html, { href: techniquePath(slug), quiet: true }), { gap: "xs" }).children(
        Text(html.span, { size: "xs", quiet: true }).children(label),
        html.span.children(verbatim(name)),
      ),
    ),
    Option.getOrNull,
  );
  return html.div.children(link);
};

/** @stability experimental */
export const TechniquePager = <Msg>({
  html,
  slug,
}: Readonly<{ html: Html.H<Msg>; slug: string }>): HtmlElement<Msg, "nav"> =>
  Cluster(html.nav, { justify: "between", gap: "md" })
    .attr("aria-label", messages.text("pagerLabel"))
    .children(
      PagerLink({
        html,
        label: messages.text("previousLabel"),
        technique: neighbor(slug, PREVIOUS),
      }),
      PagerLink({ html, label: messages.text("nextLabel"), technique: neighbor(slug, NEXT) }),
    );
