import type { LocalizedText } from "@masseater.dev/plover";
import { Option } from "effect";
import type { Html } from "effect/ui/html";
import { FileUp } from "lucide";

import type { HtmlElement } from "#/element-types.ts";

import { Icon } from "./icon.ts";

/** @hime5 effect-ui.file-button.file-button-class */
const FILE_BUTTON_CLASS =
  "border-input hover:bg-accent dark:bg-input/30 has-focus-visible:border-ring has-focus-visible:ring-ring/50 inline-flex h-9 cursor-pointer items-center gap-2 rounded-md border px-3 text-sm shadow-xs has-focus-visible:ring-3 [&_svg]:size-4";

/** @stability experimental */
export type FileButtonOptions<Msg> = Readonly<{
  html: Html.H<Msg>;
  label: LocalizedText;
  accept: Option.Option<string>;
  onChoose: (files: readonly File[]) => Msg;
}>;

/** @stability experimental */
export const FileButton = <Msg>({
  html,
  label,
  accept,
  onChoose,
}: FileButtonOptions<Msg>): HtmlElement<Msg, "label"> => {
  const input = html.input
    .attr("type", "file")
    .class("sr-only")
    .value("")
    .on("change", ({ files }) => onChoose(files));
  return html.label.class(FILE_BUTTON_CLASS).children(
    Icon({ html, node: FileUp }),
    label,
    Option.match(accept, {
      onNone: () => input,
      onSome: (types) => input.attr("accept", types),
    }),
  );
};
