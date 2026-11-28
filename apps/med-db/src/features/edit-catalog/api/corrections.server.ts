import { Effect, Match } from "effect";

import type {
  CorrectEntryInput,
  DeleteEntryInput,
  MergeEntriesInput,
} from "#/entities/catalog/index.ts";

import { deletePart, updatePart } from "./part-write.server.ts";
import { mergePeople } from "./person-write.server.ts";
import type { Step } from "./resolve.server.ts";
import { deleteSong, mergeSongs, updateSong } from "./song-write.server.ts";
import { deleteVideo, updateVideo } from "./video-write.server.ts";

export const corrected = (
  input: typeof CorrectEntryInput.Type,
): Step<Readonly<{ entry: string; detail: object }>> =>
  Match.value(input).pipe(
    Match.discriminatorsExhaustive("entry")({
      song: (changes) => updateSong(changes),
      video: (changes) => updateVideo(changes),
      part: (changes) => updatePart(changes),
    }),
    Effect.map((detail) => ({ entry: input.entry, detail })),
  );

export const merged = (
  input: typeof MergeEntriesInput.Type,
): Step<Readonly<{ entry: string; detail: object }>> =>
  Match.value(input).pipe(
    Match.discriminatorsExhaustive("entry")({
      song: (merge) => mergeSongs(merge),
      person: (merge) => mergePeople(merge),
    }),
    Effect.map((detail) => ({ entry: input.entry, detail })),
  );

export const deleted = (
  input: typeof DeleteEntryInput.Type,
): Step<Readonly<{ entry: string; id: number }>> =>
  Match.value(input.entry).pipe(
    Match.when("song", () => deleteSong(input.id)),
    Match.when("video", () => deleteVideo(input.id)),
    Match.when("part", () => deletePart(input.id)),
    Match.exhaustive,
    Effect.map(() => ({ entry: input.entry, id: input.id })),
  );
