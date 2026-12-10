import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { Html } from "effect/ui/html";

/** @hime5 med-db.badge.base */
const BASE =
  "inline-flex w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-full border border-transparent px-2 py-0.5 text-xs font-bold whitespace-nowrap";

/** @hime5 med-db.badge.variant */
export const BADGE_VARIANT = {
  default: "default",
  secondary: "secondary",
  outline: "outline",
  pink: "pink",
  cyan: "cyan",
  green: "green",
  orange: "orange",
} as const;

/** @hime5 med-db.badge.variants */
const VARIANTS = {
  default: "bg-primary text-primary-foreground",
  secondary: "bg-secondary text-secondary-foreground",
  outline: "border-border text-foreground",
  pink: "bg-comment-pink text-primary-foreground",
  cyan: "bg-comment-cyan text-primary-foreground",
  green: "bg-comment-green text-primary-foreground",
  orange: "bg-comment-orange text-primary-foreground",
} as const;

/** @stability experimental */
export type BadgeVariant = keyof typeof VARIANTS;

/** @stability experimental */
export const Badge = <Msg>(html: Html.H<Msg>, variant: BadgeVariant): HtmlElement<Msg, "span"> =>
  html.span.class(BASE, VARIANTS[variant]).attr("data-slot", "badge");
