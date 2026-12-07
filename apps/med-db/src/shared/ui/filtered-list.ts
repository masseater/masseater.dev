import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { AsyncResult } from "effect/reactivity";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { revealed } from "#/shared/lib/revealed.ts";
import { ListMessage } from "#/shared/model/index.ts";

import { KeywordFilter } from "./keyword-form.ts";
import { LoadedList } from "./loaded.ts";
import { MoreRows } from "./more-rows.ts";

/** @stability experimental */
export type ListMsg = typeof ListMessage.Type;

/** @stability experimental */
export type Listed<Item, Failure> = Readonly<{
  label: string;
  keyword: string | undefined;
  result: AsyncResult.AsyncResult<readonly Item[], Failure>;
  filter: (items: readonly Item[]) => readonly Item[];
  shown: number;
  render: (items: readonly Item[]) => View.Input<ListMsg>;
}>;

const typed = (keyword: string): ListMsg => ListMessage.TypedKeyword({ keyword });

/** @stability experimental */
export const ListSearch = (
  html: Html.H<ListMsg>,
  { label, keyword }: Readonly<{ label: string; keyword: string | undefined }>,
): HtmlElement<ListMsg, "div"> =>
  html.div
    .class("max-w-xl")
    .children(
      KeywordFilter(html, { label, keyword, typed, submitted: ListMessage.SubmittedKeyword() }),
    );

/** @stability experimental */
export const ListResults = <Item, Failure>(
  html: Html.H<ListMsg>,
  { result, filter, shown, render }: Omit<Listed<Item, Failure>, "label" | "keyword">,
): View.Content<ListMsg> =>
  LoadedList(html, {
    result,
    shown: (items): HtmlElement<ListMsg, "div"> => {
      const revealedRows = revealed(filter(items), shown);
      const more = MoreRows(html, {
        shown,
        hasMore: revealedRows.hasMore,
        reached: ListMessage.ReachedEnd(),
      });
      return html.div.class("contents").children(render(revealedRows.shown), more);
    },
  });

/** @stability experimental */
export const FilteredList = <Item, Failure>(
  html: Html.H<ListMsg>,
  listed: Listed<Item, Failure>,
): View.Children<ListMsg, never> => [ListSearch(html, listed), ListResults(html, listed)];
