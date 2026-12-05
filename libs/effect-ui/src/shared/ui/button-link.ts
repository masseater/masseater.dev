import type { Html } from "@effect/ui/html";
import { buttonVariants } from "@r_masseater/masseater-utils/ui/button-variants";
import type { VariantProps } from "class-variance-authority";

import type { HtmlElement } from "#/shared/lib/element-types.ts";

/** @stability experimental */
export type ButtonLinkOptions<Msg> = Readonly<{ html: Html.H<Msg>; href: string }> &
  Readonly<VariantProps<typeof buttonVariants>>;

/** @stability experimental */
export const ButtonLink = <Msg>({
  html,
  href,
  variant,
  size,
}: ButtonLinkOptions<Msg>): HtmlElement<Msg, "a"> =>
  html.a.class(buttonVariants({ variant, size })).attrs({ href, "data-slot": "button" });
