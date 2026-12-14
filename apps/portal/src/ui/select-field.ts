import type { LocalizedText } from "@masseater.dev/plover";
import { Label, NativeSelect, SelectOption, Stack, Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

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
}>): HtmlElement<Msg, "label"> =>
  Stack(Label(html), { gap: "xs" }).children(
    Text(html.span, { size: "xs", bold: true }).children(label),
    NativeSelect(html)
      .attr("name", name)
      .children(
        SelectOption(html, { value: EVERY, selected: value === EVERY })
          .key(EVERY)
          .children(all),
        ...pipe(
          choices,
          Arr.map((choice) =>
            SelectOption(html, { value: choice.value, selected: choice.value === value })
              .key(choice.value)
              .children(choice.label),
          ),
        ),
      ),
  );
