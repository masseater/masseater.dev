import type { Html } from "@effect/ui/html";
import { Redacted } from "effect";

import { Input } from "./input.ts";
import type { InputElement } from "./input.ts";

/** @stability experimental */
export type ApiKeyInputOptions<Msg> = Readonly<{
  html: Html.H<Msg>;
  label: string;
  apiKey: Redacted.Redacted;
  onChange: (apiKey: Redacted.Redacted) => Msg;
}>;

/** @stability experimental */
export const ApiKeyInput = <Msg>({
  html,
  label,
  apiKey,
  onChange,
}: ApiKeyInputOptions<Msg>): InputElement<Msg> =>
  Input({
    html,
    props: { value: Redacted.value(apiKey) },
    onUpdate: ({ value }) => onChange(Redacted.make(value)),
  }).attrs({ type: "password", autocomplete: "off", placeholder: label, "aria-label": label });
