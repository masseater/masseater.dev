import type { LocalizedText } from "@masseater.dev/plover";
import {
  HEADING_MARK_CLASS,
  headingCountVariants,
  headingVariants,
} from "@r_masseater/react-ui/heading-class";
import type { HeadingVariant } from "@r_masseater/react-ui/heading-class";
import { Option, pipe } from "effect";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { HtmlElement } from "#/element-types.ts";

/** @stability experimental */
export type HeadingOptions<Msg> = Readonly<{
  html: Html.H<Msg>;
  variant: HeadingVariant;
  count?: LocalizedText;
  children: View.Children<Msg, never>;
}>;

/** @stability experimental */
export const Heading = <Msg>({
  html,
  variant,
  count,
  children,
}: HeadingOptions<Msg>): HtmlElement<Msg, "h2"> => {
  const mark = pipe(
    Option.liftPredicate(variant, (shown) => shown === "marked"),
    Option.map(() =>
      html.span
        .class(HEADING_MARK_CLASS)
        .attrs({ "aria-hidden": "true", "data-slot": "heading-mark" }),
    ),
    Option.toArray,
  );
  const counted = pipe(
    Option.fromUndefinedOr(count),
    Option.map((shown) => html.span.class(headingCountVariants({ variant })).children(shown)),
    Option.toArray,
  );
  return html.h2
    .class(headingVariants({ variant }))
    .attrs({ "data-slot": "heading" })
    .children(...mark, ...children, ...counted);
};
