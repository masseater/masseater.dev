import { shownList, verbatim } from "@r_masseater/plover";
import { Cluster, Link, Stack, Text, tones, hrefOf } from "@r_masseater/plover/ui";
import { Array as Arr, Option, Schema, pipe } from "effect";
import { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { AppRoute, keywordArgs, keywordOf } from "#/routes/index.ts";
import { dayOf } from "#/show-time/index.ts";
import {
  HitList,
  ReadDecks,
  SearchSlides,
  deckUrl,
  pdfUrl,
  tagsOf,
  withTag,
} from "#/slide/index.ts";
import type { DeckValue } from "#/slide/index.ts";
import {
  Card,
  Chip,
  CardHeader,
  ChipLinks,
  Row,
  RowList,
  SearchField,
  TagList,
} from "#/ui/index.ts";

/** @hime5 portal.slides-page.action */
const ACTION = AppRoute.print(AppRoute.Slides({ search: {} }));

/** @hime5 portal.slides-page.no-args */
const NO_ARGS = {} as const;

const decksArgs = (keyword: string | undefined): Option.Option<typeof NO_ARGS> =>
  Option.liftPredicate(NO_ARGS, () => Option.isNone(keywordOf(keyword)));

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
}>): ReturnType<Html.H<Msg>["li"]["attr"]> => {
  const href = hrefOf(AppRoute, AppRoute.Slides({ search }));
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
}>): readonly ReturnType<Html.H<Msg>["li"]["attr"]>[] =>
  pipe(
    tagsOf(decks),
    Arr.map((value) =>
      TagChip({ html, label: value, search: { tag: value }, current: Option.contains(tag, value) }),
    ),
  );

const DeckLinks = <Msg>({
  html,
  deck,
}: Readonly<{ html: Html.H<Msg>; deck: DeckValue }>): ReturnType<Html.H<Msg>["div"]["attr"]> => {
  const title = Text(Link(html, { href: deckUrl(deck.file), external: true, quiet: true }), {
    bold: true,
  }).children(verbatim(deck.title));
  const pdf = Text(Link(html, { href: pdfUrl(deck.file), external: true, tone: tones().primary }), {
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
}: Readonly<{ html: Html.H<Msg>; deck: DeckValue }>): ReturnType<Html.H<Msg>["li"]["attr"]> =>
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
}>): ReturnType<Html.H<Msg>["div"]["attr"]> => {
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

/** @stability experimental */
export const SlidesPage = Html.component({
  name: "SlidesPage",
  props: Schema.Struct({ route: AppRoute.subset(["Slides"]) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    hits: {
      query: SearchSlides,
      args: ({ props }) => Option.getOrUndefined(keywordArgs(props.route.search.keyword)),
    },
    decks: {
      query: ReadDecks,
      args: ({ props }) => Option.getOrUndefined(decksArgs(props.route.search.keyword)),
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
          shownList(html, html.queries.decks, {
            empty: messages.text("slidesPageNoDecks"),
            ready: (decks) => DeckList({ html, decks, tag: Option.fromUndefinedOr(search.tag) }),
          }),
        onSome: () =>
          shownList(html, html.queries.hits, {
            empty: messages.text("slidesPageNoHits"),
            ready: (hits) => HitList({ html, hits, label: messages.text("slidesPageHits") }),
          }),
      }),
    );
  },
});
