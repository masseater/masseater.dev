import type { verbatim } from "@r_masseater/plover";
import { Field, NativeSelect, SelectOption } from "@r_masseater/plover/ui";
import { Array as Arr, Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

type LocalizedText = ReturnType<typeof verbatim>;

/**
 * @hime5 portal.ui.select-field.choice
 * @stability experimental
 */
export type Choice = Readonly<{ value: string; label: LocalizedText }>;

/** @hime5 portal.select-field.every */
const EVERY = "";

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
}>): View.Content<Msg> => {
  const options = pipe(
    choices,
    Arr.map((choice) =>
      SelectOption(html, { value: choice.value, selected: choice.value === value })
        .key(choice.value)
        .children(choice.label),
    ),
  );
  const every = SelectOption(html, { value: EVERY, selected: value === EVERY })
    .key(EVERY)
    .children(all);
  return Field(html, {
    label,
    description: Option.none(),
    error: Option.none(),
    control: (control) => NativeSelect(html, { label: control, name }).children(every, ...options),
  });
};
