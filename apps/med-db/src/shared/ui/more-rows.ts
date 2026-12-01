import { Mount } from "@effect/ui";
import type { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { NearEnd } from "@masseater.dev/plover";
import { Option, pipe } from "effect";

/** @stability experimental */
export const MoreRows = <Msg>(
  html: Html.H<Msg>,
  { shown, hasMore, reached }: Readonly<{ shown: number; hasMore: boolean; reached: Msg }>,
): readonly HtmlElement<Msg, "div">[] =>
  pipe(
    Option.liftPredicate(html, () => hasMore),
    Option.map((found) =>
      found.div
        .key(`more-${shown.toString()}`)
        .class("h-px")
        .attr("aria-hidden", "true")
        .onMount(NearEnd().pipe(Mount.map(() => reached))),
    ),
    Option.toArray,
  );
