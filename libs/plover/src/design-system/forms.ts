import { Option } from "effect";
import type { Html } from "effect/ui/html";
import { FileUp } from "lucide";

import type { LocalizedText } from "#/i18n/index.ts";

import { flagged, styled } from "./attributed.ts";
import type { HtmlElement, VoidHtmlElement } from "./element.ts";
import { Icon } from "./icon.ts";

/** @stability experimental */
export const TextArea = <Msg>(html: Html.H<Msg>): VoidHtmlElement<Msg, "textarea"> =>
  styled(html.textarea, "textarea");

/** @stability experimental */
export const NativeSelect = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "select"> =>
  styled(html.select, "native-select");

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
export const Label = <Msg>(html: Html.H<Msg>): HtmlElement<Msg, "label"> =>
  styled(html.label, "field-label");

/** @stability experimental */
export const FileButton = <Msg>(
  html: Html.H<Msg>,
  options: Readonly<{
    label: LocalizedText;
    accept: Option.Option<string>;
    onChoose: (files: readonly File[]) => Msg;
  }>,
): HtmlElement<Msg, "label"> => {
  const input = styled(html.input, "visually-hidden", {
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
