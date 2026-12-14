import { shown as shownBy, shownList } from "@masseater.dev/plover";
import type { NotList } from "@masseater.dev/plover";
import { EmptyState, FailedState, Text } from "@masseater.dev/plover/ui";
import type { Array as Arr } from "effect";
import type { AsyncResult } from "effect/reactivity";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";

const waiting = <Msg, Services>(
  html: Html.H<Msg>,
): Readonly<{
  loading: () => View.Content<Msg, Services>;
  failed: () => View.Content<Msg, Services>;
}> => ({
  loading: () =>
    Text(html.p, { quiet: true }).attr("role", "status").children(messages.text("loading")),
  failed: () => FailedState(html, { title: messages.text("loadFailed") }),
});

/** @stability experimental */
export const Loaded = <Msg, Services, Found, Failure>(
  html: Html.H<Msg>,
  {
    result,
    shown,
  }: Readonly<{
    result: AsyncResult.AsyncResult<Found, Failure> & NotList<Found>;
    shown: (found: Found) => View.Content<Msg, Services>;
  }>,
): View.Content<Msg, Services> => shownBy(result, { ...waiting(html), ready: shown });

/** @stability experimental */
export const LoadedList = <Msg, Services, Item, Failure>(
  html: Html.H<Msg>,
  {
    result,
    shown,
  }: Readonly<{
    result: AsyncResult.AsyncResult<readonly Item[], Failure>;
    shown: (items: Arr.NonEmptyReadonlyArray<Item>) => View.Content<Msg, Services>;
  }>,
): View.Content<Msg, Services> =>
  shownList(result, {
    ...waiting(html),
    empty: () => EmptyState(html, { title: messages.text("none") }),
    ready: shown,
  });
