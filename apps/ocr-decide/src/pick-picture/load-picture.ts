import { Access, Command } from "@masseater.dev/plover";
import { Effect, Layer, Match, Predicate, Schema } from "effect";
import { FetchHttpClient, HttpClient } from "effect/http";

import { SourceSchema, pictureBytes } from "#/extraction/index.ts";
import type { Source } from "#/extraction/index.ts";
import { PicturePickerMessage } from "#/pick-picture/messages.ts";

const urlOf = (source: Source): string =>
  Match.value(source).pipe(
    Match.when(Predicate.isString, (url) => url),
    Match.orElse((file) => URL.createObjectURL(file)),
  );

/** @stability experimental */
export class LoadPicture extends Command.Service<LoadPicture>()({
  impact: "reversible",
  invalidates: () => [],
  access: Access.public,
  args: { name: Schema.String, source: SourceSchema },
  success: PicturePickerMessage,
  mode: "switch",
}) {}

/**
 * @hime5 ocr-decide.load-picture.load-picture-layer
 * @stability experimental
 */
export const loadPictureLayer = LoadPicture.toLayer(
  Effect.gen(function* build() {
    const client = yield* HttpClient.HttpClient;
    return ({ name, source }): Effect.Effect<typeof PicturePickerMessage.Type> => {
      const url = urlOf(source);
      return pictureBytes(source).pipe(
        Effect.provideService(HttpClient.HttpClient, client),
        Effect.match({
          onSuccess: () => PicturePickerMessage.LoadedPicture({ picture: { name, url, source } }),
          onFailure: () => PicturePickerMessage.FailedLoadPicture({ name }),
        }),
      );
    };
  }),
);

/**
 * @hime5 ocr-decide.load-picture.load-picture-live
 * @stability experimental
 */
export const loadPictureLive = loadPictureLayer.pipe(Layer.provide(FetchHttpClient.layer));
