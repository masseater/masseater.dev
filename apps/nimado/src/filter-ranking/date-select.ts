import type { LocalizedText } from "@masseater.dev/plover";
import { Field, NativeSelect, SelectOption, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const DateSelect = <Msg>({
  html,
  label,
  dates,
  value,
  onChoose,
}: Readonly<{
  html: Html.H<Msg>;
  label: LocalizedText;
  dates: readonly string[];
  value: string;
  onChoose: (date: string) => Msg;
}>): HtmlElement<Msg, "div"> => {
  const options = pipe(
    dates,
    Arr.map((date) => SelectOption(html, { value: date }).key(date).children(date)),
  );
  return Text(html.div, { size: "sm" }).children(
    Field(html, {
      label,
      description: Option.none(),
      error: Option.none(),
      control: (control) =>
        Text(NativeSelect(html, { label: control }), { numeric: true })
          .value(value)
          .on("change", ({ value: chosen }) => onChoose(chosen))
          .children(options),
    }),
  );
};
