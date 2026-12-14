import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

/**
 * @hime5 portal.ui.select-field.choice
 * @stability experimental
 */
export type Choice = Readonly<{ value: string; label: LocalizedText }>;

/** @hime5 portal.select-field.select */
const SELECT =
  "border-input focus-visible:ring-ring h-10 min-w-36 rounded-md border bg-white px-3 text-sm font-normal outline-hidden focus-visible:ring-2";

/** @hime5 portal.select-field.every */
const EVERY = "";

const ChoiceOption = <Msg>({
  html,
  choice,
  value,
}: Readonly<{ html: Html.H<Msg>; choice: Choice; value: string }>): HtmlElement<Msg, "option"> =>
  html.option
    .key(choice.value)
    .attr("value", choice.value)
    .selected(choice.value === value)
    .children(choice.label);

const optionsOf = <Msg>({
  html,
  choices,
  value,
}: Readonly<{
  html: Html.H<Msg>;
  choices: readonly Choice[];
  value: string;
}>): readonly HtmlElement<Msg, "option">[] =>
  pipe(
    choices,
    Arr.map((choice) => ChoiceOption({ html, choice, value })),
  );

/** @stability experimental */
export const SelectField = <Msg>({
  html,
  all,
  choices,
  label,
  name,
  value,
}: Readonly<{
  html: Html.H<Msg>;
  all: LocalizedText;
  choices: readonly Choice[];
  label: LocalizedText;
  name: string;
  value: string;
}>): HtmlElement<Msg, "label"> =>
  html.label.class("flex flex-col gap-1 text-xs font-bold").children(
    label,
    html.select
      .class(SELECT)
      .attr("name", name)
      .children(
        html.option
          .key(EVERY)
          .attr("value", EVERY)
          .selected(value === EVERY)
          .children(all),
        ...optionsOf({ html, choices, value }),
      ),
  );
