import { baseName, withoutExtension } from "@r_masseater/quinvaro";
import { Array as Arr, Effect, Option, Order, pipe, Record as Rec } from "effect";
import { expect, test } from "vite-plus/test";

import { WORKGROUPS } from "#/dance-effect/index.ts";

import { gpuEffectOf } from "./dance-shaders.ts";

/** @hime5 portfolio.dance-shaders.test.confetti-workgroups */
const CONFETTI_WORKGROUPS = 24;

/** @hime5 portfolio.dance-shaders.test.compute-prelude */
const COMPUTE_PRELUDE = "prelude-compute";

/** @hime5 portfolio.dance-shaders.test.files */
const files: Readonly<Record<string, string>> = pipe(
  import.meta.glob<string>(
    "../../dance-stage/shaders/{prelude*,epilogue-webgpu.glsl,confetti.*,cellular-automaton.*}",
    { query: "?raw", import: "default", eager: true },
  ),
  Rec.mapKeys(baseName),
);

/** @hime5 portfolio.dance-shaders.test.computes */
const computes = pipe(
  import.meta.glob<string>("../../dance-stage/shaders/*.wgsl", { query: "?raw", eager: true }),
  Rec.keys,
  Arr.map((path) => withoutExtension(baseName(path))),
  Arr.filter((slug) => slug !== COMPUTE_PRELUDE),
);

const read = (path: string): Promise<Uint8Array> =>
  pipe(
    Rec.get(files, baseName(path)),
    Option.match({
      onNone: () => Promise.reject(new Error(`${path} は無い`)),
      onSome: (text) => Promise.resolve(new TextEncoder().encode(text)),
    }),
  );

test("compute shader のある効果は、WORKGROUPS の登録を workgroups にする", () =>
  expect(Effect.runPromise(gpuEffectOf(read, "shaders/confetti.frag"))).resolves.toMatchObject({
    passes: [{ inputs: [] }],
    computes: [{ workgroups: CONFETTI_WORKGROUPS }],
  }));

test("パスの入力は WebGPU の bind group の順に並ぶ", () =>
  expect(
    Effect.runPromise(gpuEffectOf(read, "shaders/cellular-automaton.frag")),
  ).resolves.toMatchObject({
    passes: [{ inputs: ["life"] }, { inputs: ["life"] }],
    computes: [],
  }));

test("compute shader と WORKGROUPS の登録が過不足なく対応する", () => {
  expect(Arr.sort(Rec.keys(WORKGROUPS), Order.String)).toStrictEqual(
    Arr.sort(computes, Order.String),
  );
});
