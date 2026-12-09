import { Schema } from "effect";
import type { Effect } from "effect";

import { LoggedSchema } from "#/studio/index.ts";
import type { Logged, Stem } from "#/studio/index.ts";

/** @hime5 fumx-studio.plugin.parts.part-done */
export interface PartDone {
  readonly key: string;
  readonly stem: Stem;
  readonly logged: readonly Logged[];
}

/** @hime5 fumx-studio.plugin.parts.part-runner */
export type PartRunner = (
  keys: readonly string[],
) => (done: (part: PartDone) => void) => Effect.Effect<readonly string[]>;

const owning = <View extends ArrayBufferView>(
  view: abstract new (...input: readonly never[]) => View,
): Schema.declare<View & ArrayBufferView<ArrayBuffer>> =>
  Schema.declare(
    (input): input is View & ArrayBufferView<ArrayBuffer> =>
      input instanceof view && input.buffer instanceof ArrayBuffer,
  );

/** @hime5 fumx-studio.plugin.parts.stem-schema */
const StemSchema = Schema.Struct({
  frames: Schema.Finite,
  scale: Schema.Finite,
  segments: owning(Int32Array),
  data: owning(Int16Array),
});

/** @hime5 fumx-studio.plugin.parts.ready */
const Ready = Schema.Struct({ ready: Schema.Literal(true) });

/** @hime5 fumx-studio.plugin.parts.rendered */
const Rendered = Schema.Struct({
  key: Schema.String,
  stem: StemSchema,
  logged: Schema.Array(LoggedSchema),
});

/** @hime5 fumx-studio.plugin.parts.part-reply-schema */
export const PartReplySchema = Schema.Union([Ready, Rendered]);

export type PartReply = typeof PartReplySchema.Type;

/** @hime5 fumx-studio.plugin.parts.loaded */
const Loaded = Schema.Struct({
  song: Schema.String,
  samples: Schema.Record(
    Schema.String,
    Schema.declare((input): input is Float32Array => input instanceof Float32Array),
  ),
});

/** @hime5 fumx-studio.plugin.parts.part-ask-schema */
export const PartAskSchema = Schema.Union([Loaded, Schema.Struct({ key: Schema.String })]);

export type PartAsk = typeof PartAskSchema.Type;
