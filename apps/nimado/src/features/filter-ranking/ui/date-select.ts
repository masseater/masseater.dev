import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, pipe } from "effect";

/** @stability experimental */
export const DateSelect = <Msg>({
  html,
  label,
  dates,
  value,
  onChoose,
}: Readonly<{
  html: Html.H<Msg>;
  label: string;
  dates: readonly string[];
  value: string;
  onChoose: (date: string) => Msg;
}>): HtmlElement<Msg, "label"> => {
  const options = pipe(
    dates,
    Arr.map((date) => html.option.key(date).attr("value", date).children(date)),
  );
  const select = html.select
    .class("bg-background rounded-md border px-2 py-1 tabular-nums")
    .value(value)
    .on("change", ({ value: chosen }) => onChoose(chosen))
    .children(options);
  return html.label.class("flex items-center gap-2 text-sm").children(label, select);
};
