import { Access, Command } from "@masseater.dev/plover";
import { INVOICE_FIELDS, extract, openRouterWithKey } from "@r_masseater/ocr-decide";
import { Array as Arr, Duration, Effect, Layer, Redacted, Schema, pipe } from "effect";
import { FetchHttpClient, HttpClient } from "effect/http";

import { SourceSchema, WAYS, linesOf, pictureBytes } from "#/extraction/index.ts";
import { RunPanelMessage } from "#/run-extract/messages.ts";

/** @hime5 ocr-decide.run-extract.unknown-way */
const UNKNOWN_WAY = { message: "unknown way" } as const;

const reasonOf = (error: Readonly<{ message: string; reason?: string }>): string =>
  error.reason ?? error.message;

/** @stability experimental */
export class RunExtract extends Command.Service<RunExtract>()({
  impact: "reversible",
  invalidates: () => [],
  access: Access.public,
  args: {
    source: SourceSchema,
    apiKey: Schema.Redacted(Schema.String),
    way: Schema.String,
  },
  success: RunPanelMessage,
  mode: "switch",
}) {}

/**
 * @hime5 ocr-decide.run-extract.run-extract-layer
 * @stability experimental
 */
export const runExtractLayer = RunExtract.toLayer(
  Effect.gen(function* build() {
    const client = yield* HttpClient.HttpClient;
    return ({ source, apiKey, way }): Effect.Effect<typeof RunPanelMessage.Type> =>
      Effect.gen(function* run() {
        const found = yield* pipe(
          WAYS,
          Arr.findFirst(({ key }) => key === way),
          Effect.fromOption,
          Effect.mapError(() => UNKNOWN_WAY),
        );
        const bytes = yield* pictureBytes(source).pipe(
          Effect.provideService(HttpClient.HttpClient, client),
        );
        const context = yield* apiKey.pipe(Redacted.value, openRouterWithKey, Layer.build);
        const [elapsed, { values, costUsd }] = yield* extract({
          image: bytes,
          fields: INVOICE_FIELDS,
          method: found.method,
          model: found.model,
        }).pipe(Effect.timed, Effect.provideContext(context));
        return linesOf({ values, costUsd, seconds: Duration.toSeconds(elapsed) });
      }).pipe(
        Effect.scoped,
        Effect.match({
          onSuccess: (lines) => RunPanelMessage.SucceededExtract({ lines }),
          onFailure: (error) => RunPanelMessage.FailedExtract({ reason: reasonOf(error) }),
        }),
      );
  }),
);

/**
 * @hime5 ocr-decide.run-extract.run-extract-live
 * @stability experimental
 */
export const runExtractLive = runExtractLayer.pipe(Layer.provide(FetchHttpClient.layer));
