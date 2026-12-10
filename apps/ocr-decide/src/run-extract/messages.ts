import { Array as Arr, Option, Redacted, Schema, pipe } from "effect";
import { UiSchema } from "effect/ui";

import { LineSchema, PictureSchema, WAYS } from "#/extraction/index.ts";
import type { Source } from "#/extraction/index.ts";

/** @hime5 ocr-decide.messages.no-key */
const NO_KEY = "";

/**
 * @hime5 ocr-decide.run-extract.message
 * @stability experimental
 */
export const RunPanelMessage = UiSchema.TaggedEnum({
  ChangedApiKey: { apiKey: Schema.Redacted(Schema.String) },
  ClickedRun: {},
  SucceededExtract: { lines: Schema.Array(LineSchema) },
  FailedExtract: { reason: Schema.String },
});

/**
 * @hime5 ocr-decide.run-extract.state
 * @stability experimental
 */
export const RunState = UiSchema.TaggedEnum({
  Idle: {},
  Running: {},
  Failed: { reason: Schema.String },
  Done: { lines: Schema.Array(LineSchema) },
});

/**
 * @hime5 ocr-decide.run-extract.props
 * @stability experimental
 */
export const RunPanelProps = Schema.Struct({
  picture: Schema.Option(PictureSchema),
  way: Schema.String,
});

/**
 * @hime5 ocr-decide.run-extract.model
 * @stability experimental
 */
export const RunPanelModel = Schema.Struct({
  apiKey: Schema.Redacted(Schema.String),
  run: RunState,
});

/** @hime5 ocr-decide.messages.empty-key */
export const EMPTY_KEY = Redacted.make(NO_KEY);

/** @hime5 ocr-decide.run-extract.request */
export interface Request {
  readonly source: Source;
  readonly apiKey: Redacted.Redacted;
  readonly way: string;
}

/** @stability experimental */
export const requestOf = ({
  props: { picture, way },
  model: { apiKey, run },
}: Readonly<{
  props: typeof RunPanelProps.Type;
  model: typeof RunPanelModel.Type;
}>): Option.Option<Request> =>
  pipe(
    picture,
    Option.filter(
      () =>
        Redacted.value(apiKey) !== NO_KEY &&
        !RunState.guards.Running(run) &&
        pipe(
          WAYS,
          Arr.some(({ key }) => key === way),
        ),
    ),
    Option.map(({ source }) => ({ source, apiKey, way })),
  );
