import { drawChildren } from "@masseater.dev/entry-markdown/effect-ui";
import type { Child, Component } from "@masseater.dev/entry-markdown/effect-ui";

import { speakers } from "#/entry/speaker.ts";
import type { Side, Speaker } from "#/entry/speaker.ts";

/**
 * @hime5 portfolio.entry.speech.speech-props
 * @stability experimental
 */
export type SpeechProps = Readonly<{ speaker: Speaker; children?: Child }>;

/** @hime5 portfolio.speech.avatar-size */
const AVATAR_SIZE = "40";

/** @hime5 portfolio.speech.row-class */
const rowClass = {
  start: "flex-row",
  end: "flex-row-reverse",
} as const satisfies Record<Side, string>;

/** @hime5 portfolio.speech.bubble-class */
const bubbleClass = {
  start: "bg-card ring-foreground/10 rounded-tl-sm ring-1",
  end: "bg-muted rounded-tr-sm",
} as const satisfies Record<Side, string>;

/** @stability experimental */
export const Speech: Component<SpeechProps> =
  ({ speaker, children }) =>
  (html) => {
    const { name, avatar, side } = speakers[speaker];
    return [
      html.figure.class("my-6 flex items-start gap-3", rowClass[side]).children(
        html.figcaption
          .class(
            "text-muted-foreground prose-img:m-0 mt-0 flex w-14 shrink-0 flex-col items-center gap-1 text-xs",
          )
          .children(
            html.img.class("size-10 rounded-full").attrs({
              alt: "",
              height: AVATAR_SIZE,
              loading: "lazy",
              src: avatar,
              width: AVATAR_SIZE,
            }),
            name,
          ),
        html.div
          .class("min-w-0 rounded-2xl px-4 py-3 *:first:mt-0 *:last:mb-0", bubbleClass[side])
          .children(...drawChildren(html)(children)),
      ),
    ];
  };
