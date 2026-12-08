import { untilUnmount } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Effect, Option, Schema } from "effect";
import { Mount } from "effect/ui";
import type { Html } from "effect/ui/html";

import type { TileCrop as Crop } from "#/shared/mosaic/index.ts";

/** @hime5 mosaic.tile-crop.origin */
const ORIGIN = 0;

const DrawCrop = Mount.make(
  "DrawCrop",
  {
    args: {
      url: Schema.String,
      left: Schema.Finite,
      top: Schema.Finite,
      width: Schema.Finite,
      height: Schema.Finite,
    },
  },
  (canvas: HTMLCanvasElement, { url, left, top, width, height }) =>
    untilUnmount(
      Effect.sync(() => {
        const image = new Image();
        const paint = (): void => {
          Option.map(Option.fromNullOr(canvas.getContext("2d")), (context) => {
            context.drawImage(image, left, top, width, height, ORIGIN, ORIGIN, width, height);
          });
        };
        image.addEventListener("load", paint);
        image.src = url;
        return (): void => {
          image.removeEventListener("load", paint);
        };
      }),
    ),
);

/** @stability experimental */
export const TileCrop = <Msg>({
  html,
  crop,
}: Readonly<{ html: Html.H<Msg>; crop: Crop }>): HtmlElement<Msg, "canvas"> =>
  html.canvas
    .key(crop.url)
    .attrs({ width: String(crop.width), height: String(crop.height) })
    .class("bg-muted aspect-video w-full rounded-md")
    .onMount(DrawCrop(crop));
