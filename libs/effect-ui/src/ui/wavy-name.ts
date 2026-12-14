import { toWavyLetters } from "@r_masseater/react-ui/to-wavy-letters";
import type { WavyLetter } from "@r_masseater/react-ui/to-wavy-letters";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import type { HtmlElement } from "#/element-types.ts";
import { FollowPointer } from "#/pointer-mounts.ts";

/** @hime5 effect-ui.wavy-name.pointer-follower */
const POINTER_FOLLOWER = FollowPointer();

const Letter = <Msg>(
  html: Html.H<Msg>,
  { key, letter, style }: WavyLetter,
): HtmlElement<Msg, "span"> =>
  html.span
    .key(key)
    .class("stage-letter inline-block")
    .attr("aria-hidden", "true")
    .style({ "--i": String(style["--i"]) })
    .children(letter);

/** @stability experimental */
export const WavyName = <Msg>({
  html,
  name,
  href,
  className,
}: Readonly<{
  html: Html.H<Msg>;
  name: string;
  href: string;
  className: string;
}>): HtmlElement<Msg, "a"> => {
  const letters = pipe(
    toWavyLetters(name),
    Arr.map((letter) => Letter(html, letter)),
  );
  return html.a
    .class(
      `stage vt-site-name font-display inline-block shrink-0 whitespace-nowrap select-none ${className}`,
    )
    .attrs({ "aria-label": name, href, translate: "no" })
    .style({ "--n": String(name.length) })
    .onMount(POINTER_FOLLOWER)
    .children(letters);
};
