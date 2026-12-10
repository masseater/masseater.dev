import { Context } from "effect";

/** @hime5 telemetry-sink.admitted-digest.admitted-digest */
export const ADMITTED_DIGEST = "fa9f7fda63d5b5ceec733af725e5640b9b2f8730f5ae80c1e746984336cc00d6";

/** @hime5 telemetry-sink.config.admitted-digest.key-digest */
export const KeyDigest = Context.Reference<string>("telemetry/KeyDigest", {
  defaultValue: (): string => ADMITTED_DIGEST,
});
