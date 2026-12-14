import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

export type Choices<Value extends string> = readonly (readonly [Value, LocalizedText])[];

/** @hime5 nimado.choice-group.active */
const ACTIVE = "bg-foreground text-background border-foreground";

/** @hime5 nimado.choice-group.idle */
const IDLE = "hover:bg-muted text-muted-foreground";

const choiceButton = <Msg>({
  html,
  key,
  text,
  selected,
  message,
}: Readonly<{
  html: Html.H<Msg>;
  key: string;
  text: string;
  selected: boolean;
  message: Msg;
}>): HtmlElement<Msg, "button"> =>
  html.button
    .key(key)
    .attrs({ type: "button", "aria-pressed": `${selected}` })
    .class("rounded-full border px-3 py-1 text-sm transition-colors")
    .class(selected && ACTIVE)
    .class(!selected && IDLE)
    .on("click", message)
    .children(text);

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
}>): HtmlElement<Msg, "fieldset"> => {
  const buttons = pipe(
    labels,
    Arr.map(([choice, text]) =>
      choiceButton({
        html,
        key: choice,
        text,
        selected: choice === value,
        message: onChoose(choice),
      }),
    ),
  );
  return html.fieldset
    .class("flex flex-wrap items-center gap-1")
    .children(html.legend.class("sr-only").children(label), buttons);
};
