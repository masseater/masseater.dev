import type { LocalizedText } from "@masseater.dev/plover";
import { Button, Cluster } from "@masseater.dev/plover/ui";
import type { ButtonVariant, HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

export type Choices<Value extends string> = readonly (readonly [Value, LocalizedText])[];

const variantOf = (selected: boolean): ButtonVariant => {
  if (selected) {
    return "solid";
  }
  return "outline";
};

/** @stability experimental */
export const ChoiceGroup = <Msg, Value extends string>({
  html,
  label,
  labels,
  value,
  onChoose,
}: Readonly<{
  html: Html.H<Msg>;
  label: LocalizedText;
  labels: Choices<Value>;
  value: Value;
  onChoose: (next: Value) => Msg;
}>): HtmlElement<Msg, "div"> => {
  const buttons = pipe(
    labels,
    Arr.map(([choice, text]) =>
      Button(html, {
        onPress: onChoose(choice),
        variant: variantOf(choice === value),
        size: "sm",
      })
        .key(choice)
        .attr("aria-pressed", `${choice === value}`)
        .children(text),
    ),
  );
  return Cluster(html.div, { gap: "xs" })
    .attrs({ role: "group", "aria-label": label })
    .children(buttons);
};
