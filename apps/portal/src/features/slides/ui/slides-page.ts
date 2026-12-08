import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";
import { Html } from "effect/ui/html";

import { dayOf } from "#/shared/model/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import {
  HitRow,
  ReadDecks,
  SearchSlides,
  deckUrl,
  pdfUrl,
  tagsOf,
  withTag,
} from "#/shared/slide/index.ts";
import type { DeckValue, HitValue } from "#/shared/slide/index.ts";
import {
  CHIP,
  Card,
  CardHeader,
  ChipLinks,
  LoadedList,
  Row,
  RowList,
  SearchField,
  TagList,
  currentOf,
} from "#/shared/ui/index.ts";

/** @hime5 portal.slides-page.text */
const TEXT = {
  title: "スライド",
  search: "スライドを探す",
  decks: "デッキ",
  hits: "見つかったスライド",
  noDecks: "スライドはまだありません",
  noHits: "一致するスライドはありません",
  tags: "タグで絞る",
  all: "すべて",
  pdf: "PDF",
} as const;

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
  const link = RouteLink({ html, routes: AppRoute, route: AppRoute.Slides({ search }) });
  return html.li
    .key(label)
    .children(link.class(CHIP).attr("aria-current", currentOf(current)).children(label));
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
  const title = html.a
    .class("hover:text-muted-foreground text-std-17B-170 min-w-0")
    .attr("href", deckUrl(deck.file))
    .children(deck.title);
  const pdf = html.a
    .class("text-link shrink-0 text-xs underline underline-offset-3")
    .attr("href", pdfUrl(deck.file))
    .children(TEXT.pdf);
  return html.div.class("flex items-baseline justify-between gap-4").children(title, pdf);
};

const DeckRow = <Msg>({
  html,
  deck,
}: Readonly<{ html: Html.H<Msg>; deck: DeckValue }>): HtmlElement<Msg, "li"> =>
  Row({
    html,
    lead: dayOf(deck.updatedAt),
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
  const all = TagChip({ html, label: TEXT.all, search: NO_ARGS, current: Option.isNone(tag) });
  const rows = pipe(
    decks,
    withTag(tag),
    Arr.map((deck) => DeckRow({ html, deck })),
  );
  return html.div
    .class("flex flex-col gap-6")
    .children(
      ChipLinks({ html, label: TEXT.tags }).children(all, ...tagChips({ html, decks, tag })),
      RowList({ html, label: TEXT.decks }).children(rows),
    );
};

const HitList = <Msg>({
  html,
  hits,
}: Readonly<{ html: Html.H<Msg>; hits: readonly HitValue[] }>): HtmlElement<Msg, "ul"> =>
  RowList({ html, label: TEXT.hits }).children(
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
    return Card(html).children(
      CardHeader({ html, title: TEXT.title, meta: Option.none() }).children(
        SearchField({ html, action: ACTION, label: TEXT.search, value: search.keyword }),
      ),
      Option.match(keywordOf(search.keyword), {
        onNone: () =>
          LoadedList({
            html,
            result: html.queries.decks,
            onEmpty: () => html.p.class("text-muted-foreground text-sm").children(TEXT.noDecks),
            onSuccess: (decks) =>
              DeckList({ html, decks, tag: Option.fromUndefinedOr(search.tag) }),
          }),
        onSome: () =>
          LoadedList({
            html,
            result: html.queries.hits,
            onEmpty: () => html.p.class("text-muted-foreground text-sm").children(TEXT.noHits),
            onSuccess: (hits) => HitList({ html, hits }),
          }),
      }),
    );
  },
});
