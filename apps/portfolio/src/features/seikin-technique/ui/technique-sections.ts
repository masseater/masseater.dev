import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

import {
  EXAMPLES_HEADING,
  NEXT_LABEL,
  PAGER_LABEL,
  PREVIOUS_LABEL,
  REPRODUCTION_HEADING,
} from "#/features/seikin-technique/model/copy.ts";
import { parseEffect } from "#/shared/dance-effect/index.ts";
import { DanceCredit, DanceStage } from "#/shared/dance-stage/index.ts";
import {
  COLLECTION_TITLE,
  ROOT,
  TechniqueExamples,
  articleTitles,
  blogPath,
  techniqueList,
  techniquePath,
} from "#/shared/technique/index.ts";
import type { Origin, Technique } from "#/shared/technique/index.ts";

/** @hime5 portfolio.technique-sections.previous */
const PREVIOUS = -1;

/** @hime5 portfolio.technique-sections.next */
const NEXT = 1;

/** @hime5 portfolio.technique-sections.heading-class */
const HEADING_CLASS = "font-display text-2xl font-light";

/** @stability experimental */
export const TechniqueHeader = <Msg>({
  html,
  name,
}: Readonly<{ html: Html.H<Msg>; name: string }>): HtmlElement<Msg, "header"> =>
  html.header
    .class("flex flex-col gap-3")
    .children(
      html.a
        .class(
          "text-muted-foreground decoration-foreground/30 hover:decoration-foreground text-sm underline underline-offset-4",
        )
        .attr("href", ROOT)
        .children(COLLECTION_TITLE),
      html.h1
        .class("font-display text-4xl leading-tight font-light text-balance sm:text-6xl")
        .children(name),
    );

const Reproduction = <Msg>({
  html,
  technique,
  source,
}: Readonly<{ html: Html.H<Msg>; technique: Technique; source: string }>): HtmlElement<
  Msg,
  "div"
> =>
  html.div.class("flex flex-col gap-3").children(
    DanceStage({
      html,
      slug: technique.slug,
      source,
      label: `${technique.name}で加工したセイキンダンス`,
    }),
    html.p.class("text-sm leading-relaxed").children(parseEffect(source).note),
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
  return html.section
    .class("flex flex-col gap-4")
    .children(
      html.h2.class(HEADING_CLASS).children(REPRODUCTION_HEADING),
      stage,
      DanceCredit(html),
    );
};

/** @stability experimental */
export const ExamplesSection = <Msg>({
  html,
  technique,
}: Readonly<{ html: Html.H<Msg>; technique: Technique }>): HtmlElement<Msg, "section"> =>
  html.section
    .class("flex flex-col gap-4")
    .children(
      html.h2.class(HEADING_CLASS).children(EXAMPLES_HEADING),
      TechniqueExamples({ html, examples: technique.examples }),
    );

const OriginView = <Msg>({
  html,
  origin,
}: Readonly<{ html: Html.H<Msg>; origin: Origin }>): HtmlElement<Msg, "section"> => {
  const link = html.a
    .class("decoration-foreground/30 hover:decoration-foreground underline underline-offset-4")
    .attr("href", blogPath(origin.article))
    .children(articleTitles[origin.article]);
  const paragraphs = pipe(
    origin.summary,
    Arr.map((paragraph) => html.p.key(paragraph).class("leading-loose").children(paragraph)),
  );
  return html.section
    .key(`${origin.article}-${origin.name}`)
    .class("flex flex-col gap-3")
    .children(
      html.h2.class("text-muted-foreground text-sm").children(link, ` の「${origin.group}」より`),
      ...paragraphs,
    );
};

/** @stability experimental */
export const OriginList = <Msg>({
  html,
  origins,
}: Readonly<{ html: Html.H<Msg>; origins: readonly Origin[] }>): HtmlElement<Msg, "div"> =>
  html.div.class("flex flex-col gap-8").children(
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
  label: string;
}>): HtmlElement<Msg, "div"> => {
  const link = pipe(
    technique,
    Option.map(({ slug, name }) =>
      html.a
        .class("flex flex-col gap-1 hover:underline")
        .attr("href", techniquePath(slug))
        .children(
          html.span.class("text-muted-foreground text-xs").children(label),
          html.span.children(name),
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
  html.nav
    .attr("aria-label", PAGER_LABEL)
    .class("flex justify-between gap-4 border-t pt-6")
    .children(
      PagerLink({ html, label: PREVIOUS_LABEL, technique: neighbor(slug, PREVIOUS) }),
      PagerLink({ html, label: NEXT_LABEL, technique: neighbor(slug, NEXT) }),
    );
