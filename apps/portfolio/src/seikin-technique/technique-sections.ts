import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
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
        .children(messages.text("collectionTitle")),
      html.h1
        .class("font-display text-4xl leading-tight font-light text-balance sm:text-6xl")
        .children(verbatim(name)),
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
  html.div.class("flex flex-col gap-3").children(
    DanceStage({
      html,
      slug: technique.slug,
      source,
      label: messages.text("danceStageLabel", { name: technique.name }),
    }),
    html.p.class("text-sm leading-relaxed").children(noteOf(source)),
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
      html.h2.class(HEADING_CLASS).children(messages.text("reproductionHeading")),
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
      html.h2.class(HEADING_CLASS).children(messages.text("examplesHeading")),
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
        onSome: () =>
          html.a
            .class(
              "decoration-foreground/30 hover:decoration-foreground underline underline-offset-4",
            )
            .attr("href", blogPath(origin.article))
            .children(text),
      }),
    ),
  );
  const paragraphs = pipe(
    origin.summary,
    Arr.map((paragraph) =>
      html.p.key(paragraph).class("leading-loose").children(verbatim(paragraph)),
    ),
  );
  return html.section
    .key(`${origin.article}-${origin.name}`)
    .class("flex flex-col gap-3")
    .children(html.h2.class("text-muted-foreground text-sm").children(...heading), ...paragraphs);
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
  label: LocalizedText;
}>): HtmlElement<Msg, "div"> => {
  const link = pipe(
    technique,
    Option.map(({ slug, name }) =>
      html.a
        .class("flex flex-col gap-1 hover:underline")
        .attr("href", techniquePath(slug))
        .children(
          html.span.class("text-muted-foreground text-xs").children(label),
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
  html.nav
    .attr("aria-label", messages.text("pagerLabel"))
    .class("flex justify-between gap-4 border-t pt-6")
    .children(
      PagerLink({
        html,
        label: messages.text("previousLabel"),
        technique: neighbor(slug, PREVIOUS),
      }),
      PagerLink({ html, label: messages.text("nextLabel"), technique: neighbor(slug, NEXT) }),
    );
