import { drawChildren } from "@masseater.dev/entry-markdown/effect-ui";
import type { Child, Component } from "@masseater.dev/entry-markdown/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Cluster, Image, Stack, Surface, Text, Tone } from "@masseater.dev/plover/ui";
import type { RegisteredTone } from "@masseater.dev/plover/ui";

import { speakers } from "#/entry/speaker.ts";
import type { Side, Speaker } from "#/entry/speaker.ts";

/**
 * @hime5 portfolio.entry.speech.speech-props
 * @stability experimental
 */
export type SpeechProps = Readonly<{ speaker: Speaker; children?: Child }>;

/** @hime5 portfolio.speech.avatar-size */
const AVATAR_SIZE = 40;

const BUBBLE_TONE = { start: Tone.card, end: Tone.muted } as const satisfies Record<
  Side,
  RegisteredTone
>;

/** @stability experimental */
export const Speech: Component<SpeechProps> =
  ({ speaker, children }) =>
  (html) => {
    const { name, avatar, side } = speakers[speaker];
    return [
      Cluster(html.figure, {
        gap: "sm",
        align: "start",
        nowrap: true,
        reverse: side === "end",
      }).children(
        Text(Stack(html.figcaption, { gap: "xs", align: "center" }), {
          size: "xs",
          quiet: true,
        }).children(
          Image(html, {
            src: avatar,
            alt: verbatim(""),
            round: true,
            width: AVATAR_SIZE,
            height: AVATAR_SIZE,
          }),
          name,
        ),
        Surface(html.div, { tone: BUBBLE_TONE[side], padding: "md" }).children(
          ...drawChildren(html)(children),
        ),
      ),
    ];
  };
