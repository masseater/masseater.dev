import { shown as shownBy } from "@masseater.dev/plover";
import { Option } from "effect";
import type { AsyncResult } from "effect/reactivity";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { Missing } from "./missing.ts";

/** @stability experimental */
export const LoadedFound = <Msg, Found, Failure>(
  html: Html.H<Msg>,
  {
    result,
    shown,
  }: Readonly<{
    result: AsyncResult.AsyncResult<Found | null, Failure>;
    shown: (found: Found) => View.Content<Msg>;
  }>,
): View.Content<Msg> =>
  shownBy(html, result, (found): View.Content<Msg> =>
    Option.match(Option.fromNullOr(found), { onNone: () => Missing(html), onSome: shown }),
  );
