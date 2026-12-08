import { untilUnmount } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Effect, Option, Schema } from "effect";
import { constVoid } from "effect/Function";
import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";

import { parseEffect } from "#/shared/dance-effect/index.ts";
import { startStage } from "#/shared/dance-stage/lib/stage.ts";
import { loadTrack } from "#/shared/dance-stage/model/track.ts";

/** @hime5 portfolio.dance-stage.width */
const WIDTH = "960";

/** @hime5 portfolio.dance-stage.height */
const HEIGHT = "540";

const PlayStage = Mount.make(
  "PlayStage",
  { args: { slug: Schema.String, source: Schema.String } },
  (stage: HTMLElement, { slug, source }) =>
    untilUnmount(
      loadTrack.pipe(
        Effect.map((track) =>
          Option.match(Option.fromNullOr(stage.querySelector("canvas")), {
            onNone: () => constVoid,
            onSome: (canvas) =>
              startStage({ stage, canvas, slug, effect: parseEffect(source), track }),
          }),
        ),
      ),
    ),
);

/** @stability experimental */
export const DanceStage = <Msg>({
  html,
  slug,
  source,
  label,
}: Readonly<{ html: Html.H<Msg>; slug: string; source: string; label: string }>): HtmlElement<
  Msg,
  "div"
> =>
  html.div
    .key(slug)
    .class("skip-offscreen-stage")
    .onMount(PlayStage({ slug, source }))
    .children(
      html.canvas
        .class("bg-muted aspect-video w-full rounded-lg")
        .attrs({ "aria-label": label, height: HEIGHT, width: WIDTH }),
    );
