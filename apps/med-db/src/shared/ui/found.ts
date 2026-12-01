import type { View } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import { Option } from "effect";
import type { AsyncResult } from "effect/reactivity";

import { Loaded } from "./loaded.ts";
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
  Loaded(html, {
    result,
    shown: (found): View.Content<Msg> =>
      Option.match(Option.fromNullOr(found), { onNone: () => Missing(html), onSome: shown }),
  });
