import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { AsyncResult } from "effect/reactivity";

const LOADING = "読み込み中…";

const FAILED = "読み込めませんでした。時間をおいて開き直してください。";

/** @stability experimental */
export const Loaded = <Msg, Services, Found, Failure>(
  html: Html.H<Msg>,
  {
    result,
    shown,
  }: Readonly<{
    result: AsyncResult.AsyncResult<Found, Failure>;
    shown: (found: Found) => View.Content<Msg, Services>;
  }>,
): View.Content<Msg, Services> =>
  AsyncResult.match(result, {
    onInitial: (): View.Content<Msg, Services> =>
      html.p.class("text-muted-foreground").attr("role", "status").children(LOADING),
    onFailure: () => html.p.class("text-muted-foreground").children(FAILED),
    onSuccess: ({ value }) => shown(value),
  });
