import { Option, Redacted } from "effect";
import type { Html } from "effect/ui/html";
import { FileUp } from "lucide";

import type { LocalizedText } from "#/i18n/index.ts";

import { flagged, styled } from "./attributed.ts";
import type { HtmlElement, VoidHtmlElement } from "./element.ts";
import { Input } from "./field.ts";
import type { Labelled } from "./field.ts";
import { Icon } from "./icon.ts";

/** @stability experimental */
export const SearchForm = <Msg>(
  html: Html.H<Msg>,
  options: Readonly<{ action: string }>,
): HtmlElement<Msg, "form"> =>
  styled(html.form, "search-form", { action: options.action, method: "get" });

/** @stability experimental */
export const SelectOption = <Msg>(
  html: Html.H<Msg>,
  options: Readonly<{ value: string; selected?: boolean }>,
): HtmlElement<Msg, "option"> =>
  styled(html.option, "select-option", {
    value: options.value,
    selected: flagged(options.selected),
  });

/** @stability experimental */
export const FileButton = <Msg>(
  html: Html.H<Msg>,
  options: Readonly<{
    label: LocalizedText;
    accept: Option.Option<string>;
    onChoose: (files: readonly File[]) => Msg;
  }>,
): HtmlElement<Msg, "label"> => {
  const input = styled(html.input, "file-input", {
    "data-visually-hidden": "",
    type: "file",
    accept: Option.getOrUndefined(options.accept),
  })
    .value("")
    .on("change", ({ files }) => options.onChoose(files));
  return styled(html.label, "button", { "data-variant": "outline" }).children(
    Icon(html, { node: FileUp }),
    options.label,
    input,
  );
};

/** @stability experimental */
export const ApiKeyInput = <Msg>(
  html: Html.H<Msg>,
  options: Readonly<{
    label: Labelled;
    apiKey: Redacted.Redacted;
    onChange: (apiKey: Redacted.Redacted) => Msg;
  }>,
): VoidHtmlElement<Msg, "input"> =>
  Input(html, {
    label: options.label,
    kind: "password",
    autocomplete: "off",
    value: Redacted.value(options.apiKey),
    onUpdate: (value) => options.onChange(Redacted.make(value)),
  });
