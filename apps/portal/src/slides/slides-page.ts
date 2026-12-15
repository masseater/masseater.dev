import { verbatim } from "@masseater.dev/plover";
import { Cluster, Link, Stack, Text, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";
import { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { dayOf } from "#/model/index.ts";
import { AppRoute } from "#/routes/index.ts";
import {
  HitRow,
  ReadDecks,
  SearchSlides,
  deckUrl,
  pdfUrl,
  tagsOf,
  withTag,
} from "#/slide/index.ts";
import type { DeckValue, HitValue } from "#/slide/index.ts";
import {
  Card,
  Chip,
  CardHeader,
  ChipLinks,
  LoadedList,
  Row,
  RowList,
  SearchField,
  TagList,
} from "#/ui/index.ts";

/** @hime5 portal.slides-page.action */
const ACTION = AppRoute.print(AppRoute.Slides({ search: {} }));

/** @hime5 portal.slides-page.no-args */
const NO_ARGS = {} as const;

const keywordOf = (keyword: string | undefined): Option.Option<string> =>
  pipe(Option.fromUndefinedOr(keyword), Option.filter(Str.isNonEmpty));

const decksArgs = (keyword: string | undefined): typeof NO_ARGS | undefined =>
  pipe(
    Option.liftPredicate(NO_ARGS, () => Option.isNone(keywordOf(keyword))),
    Option.getOrUndefined,
  );

const hitsArgs = (keyword: string | undefined): Readonly<{ keyword: string }> | undefined =>
  pipe(
    keywordOf(keyword),
    Option.map((found) => ({ keyword: found })),
    Option.getOrUndefined,
  );

const TagChip = <Msg>({
  html,
  label,
  search,
  current,
}: Readonly<{
  html: Html.H<Msg>;
  label: string;
  search: Readonly<{ tag?: string }>;
  current: boolean;
}>): HtmlElement<Msg, "li"> => {
  const href = AppRoute.print(AppRoute.Slides({ search }));
  return html.li.key(label).children(Chip({ html, href, current }).children(label));
};

const tagChips = <Msg>({
  html,
  decks,
  tag,
}: Readonly<{
  html: Html.H<Msg>;
  decks: readonly DeckValue[];
  tag: Option.Option<string>;
}>): readonly HtmlElement<Msg, "li">[] =>
  pipe(
    tagsOf(decks),
    Arr.map((value) =>
      TagChip({ html, label: value, search: { tag: value }, current: Option.contains(tag, value) }),
    ),
  );

const DeckLinks = <Msg>({
  html,
  deck,
}: Readonly<{ html: Html.H<Msg>; deck: DeckValue }>): HtmlElement<Msg, "div"> => {
  const title = Text(Link(html, { href: deckUrl(deck.file), quiet: true }), {
    bold: true,
  }).children(verbatim(deck.title));
  const pdf = Text(Link(html, { href: pdfUrl(deck.file), tone: Tone.primary }), {
    size: "xs",
  }).children(messages.text("slidesPagePdf"));
  return Cluster(html.div, { gap: "md", align: "baseline", justify: "between" }).children(
    title,
    pdf,
  );
};

const DeckRow = <Msg>({
  html,
  deck,
}: Readonly<{ html: Html.H<Msg>; deck: DeckValue }>): HtmlElement<Msg, "li"> =>
  Row({
    html,
    lead: verbatim(dayOf(deck.updatedAt)),
    children: [DeckLinks({ html, deck }), TagList({ html, tags: deck.tags })],
  }).key(deck.file);

const DeckList = <Msg>({
  html,
  decks,
  tag,
}: Readonly<{
  html: Html.H<Msg>;
  decks: readonly DeckValue[];
  tag: Option.Option<string>;
}>): HtmlElement<Msg, "div"> => {
  const all = TagChip({
    html,
    label: messages.text("slidesPageAll"),
    search: NO_ARGS,
    current: Option.isNone(tag),
  });
  const rows = pipe(
    decks,
    withTag(tag),
    Arr.map((deck) => DeckRow({ html, deck })),
  );
  return Stack(html.div, { gap: "lg" }).children(
    ChipLinks({ html, label: messages.text("slidesPageTags") }).children(
      all,
      ...tagChips({ html, decks, tag }),
    ),
    RowList({ html, label: messages.text("slidesPageDecks") }).children(rows),
  );
};

const HitList = <Msg>({
  html,
  hits,
}: Readonly<{ html: Html.H<Msg>; hits: readonly HitValue[] }>): HtmlElement<Msg, "ul"> =>
  RowList({ html, label: messages.text("slidesPageHits") }).children(
    pipe(
      hits,
      Arr.map((hit) => HitRow({ html, hit })),
    ),
  );

/** @stability experimental */
export const SlidesPage = Html.component({
  name: "SlidesPage",
  props: Schema.Struct({ route: AppRoute.subset(["Slides"]) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    decks: {
      query: ReadDecks,
      args: ({ props }) => decksArgs(props.route.search.keyword),
    },
    hits: {
      query: SearchSlides,
      args: ({ props }) => hitsArgs(props.route.search.keyword),
    },
  },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) => {
    const { search } = html.props.route;
    const field = SearchField({
      html,
      action: ACTION,
      label: messages.text("slidesPageSearch"),
      value: search.keyword,
    });
    return Card(html).children(
      CardHeader({ html, title: messages.text("slidesPageTitle") }).children(field),
      Option.match(keywordOf(search.keyword), {
        onNone: () =>
          LoadedList({
            html,
            result: html.queries.decks,
            onEmpty: () =>
              Text(html.p, { size: "sm", quiet: true }).children(
                messages.text("slidesPageNoDecks"),
              ),
            onSuccess: (decks) =>
              DeckList({ html, decks, tag: Option.fromUndefinedOr(search.tag) }),
          }),
        onSome: () =>
          LoadedList({
            html,
            result: html.queries.hits,
            onEmpty: () =>
              Text(html.p, { size: "sm", quiet: true }).children(messages.text("slidesPageNoHits")),
            onSuccess: (hits) => HitList({ html, hits }),
          }),
      }),
    );
  },
});
