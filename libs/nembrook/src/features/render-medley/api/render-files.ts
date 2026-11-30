import {
  Array as Arr,
  Boolean as Bool,
  Effect,
  FileSystem,
  Option,
  Path,
  Schema,
  pipe,
} from "effect";
import type { BasicSoundBank } from "spessasynth_core";

import { SongDataSchema } from "#/entities/song/index.ts";
import { loadBank, renderMedley } from "#/features/render-medley/api/synthesize.ts";
import type { Rendered } from "#/features/render-medley/api/synthesize.ts";
import { arrange } from "#/features/render-medley/model/arrange.ts";
import type { Arranged } from "#/features/render-medley/model/arrange.ts";
import { DesignSchema } from "#/features/render-medley/model/design.ts";
import type { Design } from "#/features/render-medley/model/design.ts";
import { DRUMS } from "#/features/render-medley/model/midi.ts";
import { PlanSchema } from "#/features/render-medley/model/plan.ts";
import { TRACKS } from "#/features/render-medley/model/score.ts";

const MASTER = "Main_Output";

const decodeDesign = Schema.decodeEffect(Schema.fromJsonString(DesignSchema));

const decodeSong = Schema.decodeEffect(Schema.fromJsonString(SongDataSchema));

const encodePlan = Schema.encodeEffect(Schema.fromJsonString(PlanSchema));

const taggedError = Schema.TaggedError;

export class GateFailed extends taggedError<GateFailed, { readonly brand: unique symbol }>()(
  "GateFailed",
  { problems: Schema.Array(Schema.String) },
  { identifier: "GateFailed" },
) {}

export interface RenderJob {
  readonly design: string;
  readonly songs: string;
  readonly soundFont: string;
  readonly out: string;
  readonly stems: boolean;
}

const readSong = Effect.fn("medley.readSong")(function* readSong(directory: string, key: string) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const text = yield* fileSystem.readFileString(path.join(directory, `${key}.json`));
  const song = yield* decodeSong(text);
  return [key, song] as const;
});

const readSongs = Effect.fn("medley.readSongs")(function* readSongs(
  directory: string,
  design: Design,
) {
  const keys = new Set(
    pipe(
      design.blocks,
      Arr.map((block) => block.song),
    ),
  );
  const loaded = yield* Effect.forEach([...keys], (key) => readSong(directory, key), {
    concurrency: 1,
  });
  return new Map(loaded);
});

/** @stability experimental */
export const arrangeFrom = Effect.fn("medley.arrangeFrom")(function* arrangeFrom(job: RenderJob) {
  const fileSystem = yield* FileSystem.FileSystem;
  const text = yield* fileSystem.readFileString(job.design);
  const design = yield* decodeDesign(text);
  const songs = yield* readSongs(job.songs, design);
  return arrange(design, songs);
});

export const requirePassing = (arranged: Arranged): Effect.Effect<Arranged, GateFailed> =>
  Bool.match(Arr.isReadonlyArrayEmpty(arranged.problems), {
    onFalse: () => Effect.fail(GateFailed.make({ problems: arranged.problems })),
    onTrue: () => Effect.succeed(arranged),
  });

const stemsOf = (stems: boolean): readonly Option.Option<string>[] =>
  Bool.match(stems, {
    onFalse: () => [],
    onTrue: () =>
      pipe(
        [...TRACKS, DRUMS],
        Arr.map((name) => Option.some(name)),
      ),
  });

const writeOne = Effect.fn("medley.writeOne")(function* writeOne(
  job: RenderJob,
  rendered: Rendered,
) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* fileSystem.writeFile(path.join(job.out, `${rendered.name}.wav`), rendered.wav);
  if (rendered.name === MASTER) {
    yield* fileSystem.writeFile(path.join(job.out, "medley.mid"), rendered.midi);
  }
});

const renderAll = Effect.fn("medley.renderAll")(function* renderAll(
  job: RenderJob,
  arranged: Arranged,
  bank: BasicSoundBank,
) {
  yield* Effect.forEach(
    [Option.none<string>(), ...stemsOf(job.stems)],
    (only) =>
      renderMedley(arranged.plan, bank, only).pipe(
        Effect.flatMap((rendered) => writeOne(job, rendered)),
      ),
    { concurrency: 1 },
  );
});

/** @stability experimental */
export const writeRender = Effect.fn("medley.write")(function* writeRender(
  job: RenderJob,
  arranged: Arranged,
) {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const plan = yield* encodePlan(arranged.plan);
  const sound = yield* fileSystem.readFile(job.soundFont);
  const bank = yield* loadBank(sound);
  yield* fileSystem.makeDirectory(job.out, { recursive: true });
  yield* fileSystem.writeFileString(path.join(job.out, "plan.json"), plan);
  yield* renderAll(job, arranged, bank);
});
