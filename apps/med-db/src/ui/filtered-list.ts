import { shownList } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import { Stack } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { AsyncResult } from "effect/reactivity";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { ListMessage } from "#/model/index.ts";
import { revealed } from "#/revealed.ts";

import { KeywordFilter } from "./keyword-form.ts";
import { MoreRows } from "./more-rows.ts";

/** @stability experimental */
export type ListMsg = typeof ListMessage.Type;

/** @stability experimental */
export type Listed<Item, Failure> = Readonly<{
  label: LocalizedText;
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
  { label, keyword }: Readonly<{ label: LocalizedText; keyword: string | undefined }>,
): HtmlElement<ListMsg, "div"> =>
  html.div.children(
    KeywordFilter(html, { label, keyword, typed, submitted: ListMessage.SubmittedKeyword() }),
  );

/** @stability experimental */
export const ListResults = <Item, Failure>(
  html: Html.H<ListMsg>,
  { result, filter, shown, render }: Omit<Listed<Item, Failure>, "label" | "keyword">,
): View.Content<ListMsg> =>
  shownList(html, result, {
    empty: messages.text("none"),
    ready: (items): HtmlElement<ListMsg, "div"> => {
      const revealedRows = revealed(filter(items), shown);
      const more = MoreRows(html, {
        shown,
        hasMore: revealedRows.hasMore,
        reached: ListMessage.ReachedEnd(),
      });
      return Stack(html.div, { gap: "lg" }).children(render(revealedRows.shown), more);
    },
  });

/** @stability experimental */
export const FilteredList = <Item, Failure>(
  html: Html.H<ListMsg>,
  listed: Listed<Item, Failure>,
): View.Children<ListMsg, never> => [ListSearch(html, listed), ListResults(html, listed)];
