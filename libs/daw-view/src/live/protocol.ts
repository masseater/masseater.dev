import { Schema } from "effect";

/** @hime5 daw-view.protocol.processor */
export const PROCESSOR = "daw-view-mix";

/** @hime5 daw-view.protocol.heard */
export const HEARD = { silent: 0, started: 1, ended: 2 } as const;

/** @hime5 daw-view.live.protocol.mixer-schema */
export const MixerSchema = Schema.Struct({
  volumeDecibels: Schema.Finite,
  pan: Schema.Finite,
  muted: Schema.Boolean,
});

/** @hime5 daw-view.live.protocol.opening-schema */
export const OpeningSchema = Schema.Struct({
  init: Schema.Unknown,
  tape: Schema.optionalKey(Schema.instanceOf(MessagePort)),
  frames: Schema.optionalKey(Schema.Finite),
  blocks: Schema.optionalKey(Schema.Finite),
});

/** @hime5 daw-view.live.protocol.command-schema */
export const CommandSchema = Schema.Struct({
  play: Schema.optionalKey(Schema.Finite),
  stop: Schema.optionalKey(Schema.Literal(true)),
  mixers: MixerSchema.pipe(Schema.Array, Schema.optionalKey),
});

/** @hime5 daw-view.live.protocol.track-block-schema */
export const TrackBlockSchema = Schema.Struct({
  channels: Schema.Finite,
  scale: Schema.Finite,
  data: Schema.instanceOf(Int16Array),
});

/** @hime5 daw-view.live.protocol.delivery-schema */
export const DeliverySchema = Schema.Struct({
  block: Schema.Finite,
  tracks: Schema.Array(TrackBlockSchema),
});

/** @hime5 daw-view.live.protocol.heard-schema */
export const HeardSchema = Schema.Struct({
  heard: Schema.Literals([HEARD.started, HEARD.ended]),
  at: Schema.Finite,
  frame: Schema.Finite,
});

export type Heard = typeof HeardSchema.Type;
