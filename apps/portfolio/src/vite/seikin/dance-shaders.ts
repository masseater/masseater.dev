import { baseName, join, parent, withoutExtension, withoutSuffix } from "@r_masseater/quinvaro";
import { Array as Arr, Effect, Option, Record as Rec, Schema, String as Str, pipe } from "effect";
import { parseGlsl, parseWgsl, validate, writeWgsl } from "naga-wasm";
import type { Plugin } from "vite-plus";

import { parseEffect, SCREEN, WORKGROUPS } from "#/dance-effect/index.ts";
import type { DanceEffect, GpuCompute, GpuEffect, GpuPass, Pass } from "#/dance-effect/index.ts";

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

/** @hime5 portfolio.dance-shaders.query */
const QUERY = "?webgpu";

/** @hime5 portfolio.dance-shaders.fragment */
const FRAGMENT = ".frag";

/** @hime5 portfolio.dance-shaders.compute */
const COMPUTE = ".wgsl";

/** @hime5 portfolio.seikin.dance-shaders.prelude */
type Prelude = Readonly<{ header: string; body: string; footer: string }>;

/** @hime5 portfolio.seikin.dance-shaders.read */
export type Read = (path: string) => Promise<Uint8Array>;

/** @hime5 portfolio.seikin.dance-shaders.compute-source */
type ComputeSource = Readonly<{ body: Option.Option<string>; prelude: string }>;

const declaration = (name: string, binding: number): string =>
  `layout(set = 1, binding = ${String(binding)}) uniform texture2D ${name}Texture;\n#define ${name} sampler2D(${name}Texture, linearSampler)`;

const glslOf = ({ pass, prelude }: Readonly<{ pass: Pass; prelude: Prelude }>): string =>
  pipe(
    [
      prelude.header,
      prelude.body,
      ...pipe(pass.inputs, Arr.map(declaration)),
      pass.frag,
      prelude.footer,
    ],
    Arr.join("\n"),
  );

const wgslOf = (glsl: string): string => {
  const module = parseGlsl(glsl, { stage: "fragment" });
  const info = validate(module);
  const code = writeWgsl(module, info);
  info.free();
  module.free();
  return code;
};

const gpuPassesOf = ({
  effect,
  prelude,
}: Readonly<{ effect: DanceEffect; prelude: Prelude }>): readonly GpuPass[] =>
  pipe(
    effect.passes,
    Arr.map((pass): GpuPass => ({ code: wgslOf(glslOf({ pass, prelude })), inputs: pass.inputs })),
  );

const text = (read: Read, path: string): Effect.Effect<string> =>
  Effect.promise(() => read(path)).pipe(Effect.map((bytes) => new TextDecoder().decode(bytes)));

const siblingOf = (path: string, name: string): string => join(parent(path))(name);

const computePathOf = (path: string): string => `${withoutExtension(path)}${COMPUTE}`;

const slugOf = (path: string): string => withoutExtension(baseName(path));

const workgroupsOf = (path: string): number =>
  Option.getOrThrowWith(
    Rec.get(WORKGROUPS, slugOf(path)),
    () => new Error(`${path} の compute shader の workgroups が WORKGROUPS に無い`),
  );

const computesOf = ({
  path,
  source,
}: Readonly<{ path: string; source: ComputeSource }>): readonly GpuCompute[] =>
  pipe(
    Option.toArray(source.body),
    Arr.map((body): GpuCompute => {
      const code = `const DENSITY = vec2<u32>(${String(SCREEN.width)}u, ${String(SCREEN.height)}u);\n${source.prelude}\n${body}`;
      const module = parseWgsl(code);
      validate(module).free();
      module.free();
      return { code, workgroups: workgroupsOf(path) };
    }),
  );

const glslHeader = (header: string): string =>
  `#version 450\n#define WEBGPU 1\n#define DENSITY_WIDTH ${String(SCREEN.width)}\n#define DENSITY_HEIGHT ${String(SCREEN.height)}\n${header}`;

const taggedError = Schema.TaggedError;

class ShaderMissing extends taggedError<ShaderMissing, { readonly brand: unique symbol }>()(
  "ShaderMissing",
  { path: Schema.String },
) {}

const optionalText = (read: Read, path: string): Effect.Effect<Option.Option<string>> =>
  Effect.tryPromise({ try: () => read(path), catch: () => ShaderMissing.make({ path }) }).pipe(
    Effect.map((bytes) => new TextDecoder().decode(bytes)),
    Effect.option,
  );

export const gpuEffectOf = (read: Read, path: string): Effect.Effect<GpuEffect> => {
  const prelude = Effect.all(
    {
      header: text(read, siblingOf(path, "prelude-webgpu.glsl")).pipe(Effect.map(glslHeader)),
      body: text(read, siblingOf(path, "prelude.glsl")),
      footer: text(read, siblingOf(path, "epilogue-webgpu.glsl")),
    },
    { concurrency: 1 },
  );
  const source = Effect.all(
    {
      body: optionalText(read, computePathOf(path)),
      prelude: text(read, siblingOf(path, "prelude-compute.wgsl")),
    },
    { concurrency: 1 },
  );
  return Effect.all({ found: text(read, path), prelude, source }, { concurrency: 1 }).pipe(
    Effect.map(({ found, prelude: fragmentPrelude, source: computeSource }): GpuEffect => {
      const effect = parseEffect(found);
      return {
        passes: gpuPassesOf({ effect, prelude: fragmentPrelude }),
        computes: computesOf({ path, source: computeSource }),
      };
    }),
  );
};

const moduleOf = (read: Read, path: string): Promise<string> =>
  Effect.runPromise(
    gpuEffectOf(read, path).pipe(
      Effect.flatMap(encodeJson),
      Effect.map((json) => `export default ${json};`),
    ),
  );

export const danceShaders = (): Plugin => ({
  name: "dance-shaders",
  enforce: "pre",
  load(id): Promise<string> | undefined {
    const { fs } = this;
    return pipe(
      Option.liftPredicate(id, Str.endsWith(`${FRAGMENT}${QUERY}`)),
      Option.map(withoutSuffix(QUERY)),
      Option.map((path) => {
        this.addWatchFile(path);
        this.addWatchFile(computePathOf(path));
        return moduleOf((file) => fs.readFile(file), path);
      }),
      Option.getOrUndefined,
    );
  },
});
