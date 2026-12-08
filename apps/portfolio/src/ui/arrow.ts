import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

/** @hime5 portfolio.arrow.variants */
const VARIANTS = {
  back: { glyph: "←", className: "nudge-back inline-block" },
  tile: {
    glyph: "→",
    className:
      "nudge-forward font-display text-foreground/50 group-hover:text-foreground inline-block shrink-0 transition",
  },
} as const;

/** @stability experimental */
export const Arrow = <Msg>({
  html,
  variant,
}: Readonly<{ html: Html.H<Msg>; variant: keyof typeof VARIANTS }>): HtmlElement<Msg, "span"> =>
  html.span
    .class(VARIANTS[variant].className)
    .attr("aria-hidden", "true")
    .children(VARIANTS[variant].glyph);
