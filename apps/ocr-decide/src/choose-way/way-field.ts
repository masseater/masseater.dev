import { NativeSelect, SelectOption } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { WAYS } from "#/extraction/index.ts";
import { messages } from "#/messages.ts";

/** @stability experimental */
export const WayField = <Msg>({
  html,
  way,
  onChange,
}: Readonly<{
  html: Html.H<Msg>;
  way: string;
  onChange: (way: string) => Msg;
}>): HtmlElement<Msg, "select"> =>
  NativeSelect(html)
    .attr("aria-label", messages.text("way"))
    .value(way)
    .on("change", ({ value }) => onChange(value))
    .children(
      pipe(
        WAYS,
        Arr.map(({ key, label }) => SelectOption(html, { value: key }).key(key).children(label())),
      ),
    );
