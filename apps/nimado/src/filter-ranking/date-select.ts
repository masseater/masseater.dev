import { Cluster, Label, NativeSelect, SelectOption, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

/** @stability experimental */
export const DateSelect = <Msg>({
  html,
  id,
  label,
  dates,
  value,
  onChoose,
}: Readonly<{
  html: Html.H<Msg>;
  id: string;
  label: string;
  dates: readonly string[];
  value: string;
  onChoose: (date: string) => Msg;
}>): HtmlElement<Msg, "div"> => {
  const options = pipe(
    dates,
    Arr.map((date) => SelectOption(html, { value: date }).key(date).children(date)),
  );
  const select = Text(NativeSelect(html), { numeric: true })
    .attr("id", id)
    .value(value)
    .on("change", ({ value: chosen }) => onChoose(chosen))
    .children(options);
  return Text(Cluster(html.div, { gap: "sm", nowrap: true }), { size: "sm" }).children(
    Label(html).attr("for", id).children(label),
    select,
  );
};
