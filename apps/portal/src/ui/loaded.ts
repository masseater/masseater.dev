import type { HtmlElement } from "@masseater.dev/effect-ui";
import { shown, shownList, verbatim } from "@masseater.dev/plover";
import type { NotList } from "@masseater.dev/plover";
import { Cause, Option, pipe } from "effect";
import type { Array as Arr } from "effect";
import type { AsyncResult } from "effect/reactivity";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { messageOf } from "#/model/index.ts";

const reasonOf = <Failure>(cause: Cause.Cause<Failure>): string =>
  pipe(
    Cause.findErrorOption(cause),
    Option.match({ onNone: () => Cause.pretty(cause), onSome: messageOf }),
  );

const FailedCard = <Msg>({
  html,
  reason,
}: Readonly<{ html: Html.H<Msg>; reason: string }>): HtmlElement<Msg, "div"> =>
  html.div
    .class("bg-card rounded-xl border p-5 text-sm")
    .attr("role", "alert")
    .children(
      html.p.class("font-bold").children(messages.text("loadFailed")),
      html.p.class("text-muted-foreground break-words").children(verbatim(reason)),
    );

const waiting = <Msg>(
  html: Html.H<Msg>,
): Readonly<{
  loading: () => View.Content<Msg>;
  failed: <Failure>(cause: Cause.Cause<Failure>) => View.Content<Msg>;
}> => ({
  loading: () =>
    html.p
      .class("text-muted-foreground text-sm")
      .attr("role", "status")
      .children(messages.text("loading")),
  failed: (cause) => FailedCard({ html, reason: reasonOf(cause) }),
});

/** @stability experimental */
export const Loaded = <Msg, Value, Failure>({
  html,
  result,
  onSuccess,
}: Readonly<{
  html: Html.H<Msg>;
  result: AsyncResult.AsyncResult<Value, Failure> & NotList<Value>;
  onSuccess: (value: Value) => View.Content<Msg>;
}>): View.Content<Msg> => shown(result, { ...waiting(html), ready: onSuccess });

/** @stability experimental */
export const LoadedList = <Msg, Item, Failure>({
  html,
  result,
  onEmpty,
  onSuccess,
}: Readonly<{
  html: Html.H<Msg>;
  result: AsyncResult.AsyncResult<readonly Item[], Failure>;
  onEmpty: () => View.Content<Msg>;
  onSuccess: (items: Arr.NonEmptyReadonlyArray<Item>) => View.Content<Msg>;
}>): View.Content<Msg> => shownList(result, { ...waiting(html), empty: onEmpty, ready: onSuccess });
