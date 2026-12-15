import { Text } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import type { Html } from "effect/ui/html";

/** @hime5 portfolio.arrow.glyphs */
const GLYPHS = { back: "←", tile: "→" } as const;

/** @stability experimental */
export const Arrow = <Msg>({
  html,
  variant,
}: Readonly<{ html: Html.H<Msg>; variant: keyof typeof GLYPHS }>): HtmlElement<Msg, "span"> =>
  Text(html.span, { quiet: true }).attr("aria-hidden", "true").children(GLYPHS[variant]);
