import { Array, Effect, Option, Schema, pipe } from "effect";

import type { Mosaic } from "#/mosaic/paths.ts";

import { variantFile, variantOf } from "./files.ts";
import type { Visit } from "./files.ts";

export type Level = Mosaic["levels"][number];
/** @hime5 mosaic.compose.sources */
type Sources = readonly (readonly [number, ImageBitmap])[];

/** @hime5 mosaic.compose.block-spec */
export interface BlockSpec {
  readonly visit: Visit;
  readonly level: Level;
  readonly column: number;
  readonly row: number;
  readonly file: string;
}

/** @hime5 mosaic.compose.member */
interface Member {
  readonly left: number;
  readonly top: number;
  readonly variant: number;
}

/** @hime5 mosaic.compose.png */
const PNG = "image/png";

/** @hime5 mosaic.compose.empty */
const EMPTY = 0;

const memberOf =
  ({ visit, level, column, row }: BlockSpec) =>
  (cell: number, index: number): Option.Option<Member> => {
    const col = cell % visit.mosaic.cols;
    const line = Math.floor(cell / visit.mosaic.cols);
    const inside =
      Math.floor(col / level.block) === column && Math.floor(line / level.block) === row;
    return Option.some({
      left: (col % level.block) * level.tw,
      top: (line % level.block) * level.th,
      variant: variantOf({ visit, index }),
    }).pipe(Option.filter(() => inside));
  };

const membersOf = (spec: BlockSpec): readonly Member[] =>
  pipe(spec.visit.mosaic.cells, Array.map(memberOf(spec)), Array.getSomes);

const taggedError = Schema.TaggedError;

class ImageUnavailable extends taggedError<ImageUnavailable, { readonly brand: unique symbol }>()(
  "ImageUnavailable",
  { url: Schema.String },
) {}

const loaded = (url: string): Effect.Effect<ImageBitmap, ImageUnavailable> =>
  Effect.suspend(() => {
    const image = new Image();
    image.src = url;
    const unavailable = (): ImageUnavailable => ImageUnavailable.make({ url });
    return Effect.tryPromise({ try: () => image.decode(), catch: unavailable }).pipe(
      Effect.andThen(() =>
        Effect.tryPromise({ try: () => createImageBitmap(image), catch: unavailable }),
      ),
    );
  });

const sourceOf =
  (spec: BlockSpec) =>
  (variant: number): Effect.Effect<Option.Option<readonly [number, ImageBitmap]>> =>
    loaded(variantFile(spec.visit)(variant, spec.file)).pipe(
      Effect.map((image) => Option.some([variant, image] as const)),
      Effect.orElseSucceed(() => Option.none()),
    );

const sourcesOf = (spec: BlockSpec, members: readonly Member[]): Effect.Effect<Sources> => {
  const variants = Array.dedupe(
    pipe(
      members,
      Array.map((member) => member.variant),
    ),
  );
  return pipe(
    variants,
    Effect.forEach(sourceOf(spec), { concurrency: "unbounded" }),
    Effect.map(Array.getSomes),
  );
};

const sizeOf = (sources: Sources): Readonly<{ width: number; height: number }> =>
  pipe(
    Array.head(sources),
    Option.match({
      onNone: () => ({ width: EMPTY, height: EMPTY }),
      onSome: ([, image]) => ({ width: image.width, height: image.height }),
    }),
  );

const paint = ({
  level,
  members,
  sources,
}: Readonly<{ level: Level; members: readonly Member[]; sources: Sources }>): OffscreenCanvas => {
  const { width, height } = sizeOf(sources);
  const canvas = new OffscreenCanvas(width, height);
  const context = canvas.getContext("2d");
  const images = new Map(sources);
  for (const { left, top, variant } of members) {
    const source = images.get(variant);
    if (context !== null && source instanceof ImageBitmap) {
      context.drawImage(source, left, top, level.tw, level.th, left, top, level.tw, level.th);
    }
  }
  return canvas;
};

export const composeBlock = (spec: BlockSpec): Effect.Effect<string> =>
  Effect.gen(function* compose() {
    const members = membersOf(spec);
    const sources = yield* sourcesOf(spec, members);
    const canvas = paint({ level: spec.level, members, sources });
    for (const [, image] of sources) {
      image.close();
    }
    const blob = yield* Effect.promise(() => canvas.convertToBlob({ type: PNG }));
    return URL.createObjectURL(blob);
  }).pipe(Effect.withSpan("mosaic.compose", { attributes: { file: spec.file } }));
