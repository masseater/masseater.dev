import { SoundTouch } from "@soundtouchjs/core";

/** @hime5 nembrook.dsp.none */
const NONE = 0;

/** @hime5 nembrook.dsp.one */
const ONE = 1;

/** @hime5 nembrook.dsp.same */
const SAME = 0.002;

/** @hime5 nembrook.dsp.octave */
const OCTAVE = 12;

/** @hime5 nembrook.dsp.half */
const HALF = 2;

/** @hime5 nembrook.dsp.channels */
const CHANNELS = 2;

/** @hime5 nembrook.dsp.chunk */
const CHUNK = 4096;

/** @hime5 nembrook.dsp.seconds */
const SECONDS = { pad: 0.3, fade: 0.012 } as const;

/** @hime5 nembrook.preview-audio.dsp.cut */
export interface Cut {
  readonly sec: number;
  readonly seconds: number;
  readonly tempo: number;
  readonly shift: number;
}

/** @hime5 nembrook.preview-audio.dsp.sample-source */
export interface SampleSource {
  readonly data: Float32Array;
  readonly sampleRate: number;
}

/** @hime5 nembrook.preview-audio.dsp.cut-request */
export interface CutRequest extends SampleSource {
  readonly cut: Cut;
}

const padded = (data: Float32Array, from: number, length: number): Float32Array<ArrayBuffer> => {
  const out = new Float32Array(length);
  const start = Math.max(NONE, from);
  const end = Math.min(data.length, from + length);
  if (end > start) {
    out.set(data.subarray(start, end), start - from);
  }
  return out;
};

const interleaved = (input: Float32Array, from: number): Float32Array<ArrayBuffer> => {
  const block = new Float32Array(CHUNK * CHANNELS);
  for (let index = NONE; index < CHUNK; index += ONE) {
    const value = input[from + index] ?? NONE;
    block[index * CHANNELS] = value;
    block[index * CHANNELS + ONE] = value;
  }
  return block;
};

const drained = (touch: SoundTouch, out: Float32Array, written: number): number => {
  const frames = Math.min(touch.outputBuffer.frameCount, out.length - written);
  const block = new Float32Array(frames * CHANNELS);
  touch.outputBuffer.extract(block, NONE, frames);
  touch.outputBuffer.receive(frames);
  for (let index = NONE; index < frames; index += ONE) {
    out[written + index] = block[index * CHANNELS] ?? NONE;
  }
  return written + frames;
};

const pitched = ({ data, sampleRate }: SampleSource, ratio: number): Float32Array<ArrayBuffer> => {
  const touch = new SoundTouch({ sampleRate });
  touch.pitch = ratio;
  const out = new Float32Array(data.length);
  const limit = data.length + Math.round(sampleRate / HALF);
  let written = NONE;
  for (let from = NONE; from < limit && written < data.length; from += CHUNK) {
    touch.inputBuffer.putSamples(interleaved(data, from), NONE, CHUNK);
    touch.process();
    written = drained(touch, out, written);
  }
  return out;
};

const faded = ({ data, sampleRate }: SampleSource, seconds: number): Float32Array<ArrayBuffer> => {
  const start = Math.round(SECONDS.pad * sampleRate);
  const length = Math.round(seconds * sampleRate);
  const fade = Math.round(SECONDS.fade * sampleRate);
  const out = new Float32Array(length);
  for (let index = NONE; index < length; index += ONE) {
    const gain = Math.min(ONE, index / fade, (length - ONE - index) / fade);
    out[index] = (data[start + index] ?? NONE) * gain;
  }
  return out;
};

export const pitchRatio = ({ shift, tempo }: Pick<Cut, "shift" | "tempo">): number =>
  HALF ** (shift / OCTAVE) / tempo;

export const cutSamples = ({ data, sampleRate, cut }: CutRequest): Float32Array<ArrayBuffer> => {
  const from = Math.round((cut.sec - SECONDS.pad) * sampleRate);
  const length = Math.round((cut.seconds + SECONDS.pad * HALF) * sampleRate);
  const source = { data: padded(data, from, length), sampleRate };
  const ratio = pitchRatio(cut);
  if (Math.abs(ratio - ONE) < SAME) {
    return faded(source, cut.seconds);
  }
  return faded({ data: pitched(source, ratio), sampleRate }, cut.seconds);
};
