import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Cause, Option, pipe } from "effect";
import { AsyncResult } from "effect/reactivity";

import { messageOf } from "#/shared/model/index.ts";

const LOADING = "読み込み中…";
const FAILED = "読み込めませんでした";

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
      html.p.class("font-bold").children(FAILED),
      html.p.class("text-muted-foreground break-words").children(reason),
    );

/** @stability experimental */
export const Loaded = <Msg, Value, Failure>({
  html,
  result,
  onSuccess,
}: Readonly<{
  html: Html.H<Msg>;
  result: AsyncResult.AsyncResult<Value, Failure>;
  onSuccess: (value: Value) => View.Content<Msg>;
}>): View.Content<Msg> =>
  AsyncResult.match(result, {
    onInitial: () =>
      html.p.class("text-muted-foreground text-sm").attr("role", "status").children(LOADING),
    onFailure: ({ cause }) => FailedCard({ html, reason: reasonOf(cause) }),
    onSuccess: ({ value }) => onSuccess(value),
  });
