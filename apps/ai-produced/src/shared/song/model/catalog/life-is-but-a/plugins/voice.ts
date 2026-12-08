import { flagIn, keyOf, textIn } from "@masseater.dev/fumx-studio/plugin";
import type { InstrumentPlugin, Voice, VoiceRequest } from "@masseater.dev/fumx-studio/plugin";
import { Option } from "effect";

import { spokenOf, wordIn } from "./voice/words.ts";

/** @hime5 ai-produced.voice.cache */
const cache = new Map<string, Voice>();

const voiceOf = ({ args, samples }: VoiceRequest): Voice => {
  const source = samples[Option.getOrElse(textIn(args)("source"), () => "")] ?? new Float32Array();
  if (flagIn(args)("spoken")) {
    return { sound: spokenOf(source), label: "spoken", midi: Option.none() };
  }
  return wordIn(args)(source);
};

/** @hime5 ai-produced.voice.plugin */
export const plugin: InstrumentPlugin = {
  kind: "instrument",
  voice: (request) => cache.getOrInsertComputed(keyOf(request.args), () => voiceOf(request)),
};
