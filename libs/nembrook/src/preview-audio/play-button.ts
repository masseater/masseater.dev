import { Icon } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Boolean as Bool, Option, pipe } from "effect";
import type { Html } from "effect/ui/html";
import { Play, Square } from "lucide";

import { Playback, isActive } from "#/preview-audio/playback.ts";
import type { AnyPlayback } from "#/preview-audio/playback.ts";

/** @hime5 nembrook.play-button.stop */
const STOP = "止める";

const captionOf = (playback: AnyPlayback, text: string): string =>
  Playback.match(playback, {
    Idle: () => text,
    Rendering: ({ done, all }) => `${done}/${all}`,
    Playing: () => STOP,
  });

/** @stability experimental */
export const PlayButton = <Msg>({
  html,
  playback,
  id,
  label,
  text,
  onPress,
}: Readonly<{
  html: Html.H<Msg>;
  playback: AnyPlayback;
  id: string;
  label: string;
  text: Option.Option<string>;
  onPress: Msg;
}>): HtmlElement<Msg, "button"> => {
  const active = isActive({ playback, id });
  const shown = Bool.match(active, { onFalse: () => Playback.Idle(), onTrue: () => playback });
  return html.button
    .class("btn", Option.isNone(text) && "ico", active && "on")
    .attrs({
      type: "button",
      "aria-label": Bool.match(active, { onFalse: () => label, onTrue: () => STOP }),
      "aria-pressed": `${active}`,
    })
    .on("click", onPress)
    .children(
      Icon({ html, node: Bool.match(active, { onFalse: () => Play, onTrue: () => Square }) }),
      pipe(
        text,
        Option.map((caption) => html.span(captionOf(shown, caption))),
        Option.toArray,
      ),
    );
};
