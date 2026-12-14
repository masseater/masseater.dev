import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { LocalizedText } from "@masseater.dev/plover";
import { Option } from "effect";
import type { Html } from "effect/ui/html";

/** @hime5 portal.chip-links.chip */
export const CHIP =
  "border-line-strong hover:bg-muted aria-[current=page]:bg-primary aria-[current=page]:border-primary aria-[current=page]:text-primary-foreground inline-flex min-h-8 items-center gap-1.5 rounded-full border bg-white px-3 text-sm";

/** @stability experimental */
export const ChipLinks = <Msg>({
  html,
  label,
}: Readonly<{ html: Html.H<Msg>; label: LocalizedText }>): HtmlElement<Msg, "ul"> =>
  html.ul.class("flex flex-wrap gap-2").attrs({ "aria-label": label, role: "list" });

export const currentOf = (current: boolean): "page" | undefined =>
  Option.getOrUndefined(Option.liftPredicate("page" as const, () => current));
