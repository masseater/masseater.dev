import { shown } from "@r_masseater/plover";
import type { verbatim } from "@r_masseater/plover";
import { Grid, Stack, Text } from "@r_masseater/plover/ui";
import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";
import type { AsyncResult } from "effect/reactivity";
import type { View } from "effect/ui";
import { Html } from "effect/ui/html";

import { AppRoute } from "#/routes/index.ts";
import { HitRow, SearchSlides } from "#/slide/index.ts";
import type { HitValue } from "#/slide/index.ts";
import { RowList, SearchField, Section, messages } from "#/ui/index.ts";
import { LifeList, MemoRow, ReadMemos, ReadRecords } from "#/watashi/index.ts";
import type { MemoValue } from "#/watashi/index.ts";

type LocalizedText = ReturnType<typeof verbatim>;

/** @hime5 portal.search-page.action */
const ACTION = AppRoute.print(AppRoute.Search({ search: {} }));

const keywordOf = (keyword: string | undefined): Option.Option<string> =>
  Option.filter(Option.fromUndefinedOr(keyword), Str.isNonEmpty);

const argsOf = (keyword: string | undefined): { keyword: string } | undefined =>
  keywordOf(keyword).pipe(
    Option.map((word) => ({ keyword: word })),
    Option.getOrUndefined,
  );

const countMeta = (count: number): LocalizedText => messages.text("itemCount", { count });

const Found = <Msg, Value, Failure>({
  html,
  title,
  result,
  count,
  list,
}: Readonly<{
  html: Html.H<Msg>;
  title: LocalizedText;
  result: AsyncResult.AsyncResult<Value, Failure>;
  count: (value: Value) => number;
  list: (value: Value) => View.Content<Msg>;
}>): View.Content<Msg> =>
  shown(html, result, (value) =>
    Section({
      html,
      title,
      meta: countMeta(count(value)),
      children: [list(value)],
    }).key(title),
  );

const MemoList = <Msg>(
  html: Html.H<Msg>,
  memos: readonly MemoValue[],
): ReturnType<Html.H<Msg>["ul"]["attr"]> =>
  RowList({ html, label: messages.text("searchPageMemos") }).children(
    pipe(
      memos,
      Arr.map((memo) => MemoRow({ html, memo })),
    ),
  );

const HitList = <Msg>(
  html: Html.H<Msg>,
  hits: readonly HitValue[],
): ReturnType<Html.H<Msg>["ul"]["attr"]> =>
  RowList({ html, label: messages.text("searchPageSlides") }).children(
    pipe(
      hits,
      Arr.map((hit) => HitRow({ html, hit })),
    ),
  );

const Results = <Msg>({
  html,
  children,
}: Readonly<{
  html: Html.H<Msg>;
  children: View.Children<Msg, never>;
}>): ReturnType<Html.H<Msg>["div"]["attr"]> =>
  Grid(html.div, { gap: "lg", min: "md" }).children(...children);

/** @stability experimental */
export const SearchPage = Html.component({
  name: "SearchPage",
  props: Schema.Struct({ route: AppRoute.subset(["Search"]) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    records: { query: ReadRecords, args: ({ props }) => argsOf(props.route.search.keyword) },
    memos: { query: ReadMemos, args: ({ props }) => argsOf(props.route.search.keyword) },
    slides: { query: SearchSlides, args: ({ props }) => argsOf(props.route.search.keyword) },
  },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) => {
    const { keyword } = html.props.route.search;
    return Stack(html.div, { gap: "lg" }).children(
      SearchField({
        html,
        action: ACTION,
        label: messages.text("searchPageLabel"),
        value: keyword,
      }),
      Option.match(keywordOf(keyword), {
        onNone: () =>
          Text(html.p, { size: "sm", quiet: true }).children(messages.text("searchPageAsk")),
        onSome: () =>
          Results({
            html,
            children: [
              Found({
                html,
                title: messages.text("searchPageRecords"),
                result: html.queries.records,
                count: ({ items }) => Arr.length(items),
                list: ({ items }) =>
                  LifeList({ html, items, label: messages.text("searchPageRecords") }),
              }),
              Found({
                html,
                title: messages.text("searchPageMemos"),
                result: html.queries.memos,
                count: ({ items }) => Arr.length(items),
                list: ({ items }) => MemoList(html, items),
              }),
              Found({
                html,
                title: messages.text("searchPageSlides"),
                result: html.queries.slides,
                count: Arr.length,
                list: (hits) => HitList(html, hits),
              }),
            ],
          }),
      }),
    );
  },
});
