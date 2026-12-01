import { and, eq, max } from "drizzle-orm";
import type { BatchItem } from "drizzle-orm/batch";
import { Array as Arr, Boolean, Effect, Option, pipe, Struct } from "effect";

import type { PartChangesInput, PartInput, VideoDetail } from "#/entities/catalog/index.ts";
import { getVideo } from "#/entities/video/index.server.ts";
import { orMissing, query } from "#/shared/api/index.server.ts";
import { ToolError } from "#/shared/api/index.ts";
import { CatalogDb } from "#/shared/db/index.server.ts";
import type { CatalogStatements } from "#/shared/db/index.server.ts";
import { part, partStaff } from "#/shared/db/index.ts";

import { personByName, songByTitle, videoByTitle } from "./resolve.server.ts";
import type { Resolved } from "./resolve.server.ts";

export type Part = typeof PartInput.Type;
export type StaffRole = typeof partStaff.$inferSelect.role;
export type Staffing = Readonly<{
  role: StaffRole;
  personIds: readonly number[];
  resolved: readonly Resolved[];
}>;
type Member = Readonly<{ role: StaffRole; personId: number }>;
type Last = Readonly<{ last: number | null }>;
export type Placing = Readonly<{
  videoId: number;
  lastId: number;
  lastPosition: number;
  parts: readonly Prepared[];
}>;
export type Material = Readonly<{ songId: number | null; refVideoId: number | null }>;
type Reference = Readonly<{ id: number; resolved: readonly Resolved[] }>;
export type Prepared = Readonly<{
  values: Material & Pick<Part, (typeof PART_FIELDS)[number]>;
  staff: readonly Staffing[];
  resolved: readonly Resolved[];
}>;
type Statement = BatchItem<"sqlite">;

const VIDEO_MISSING = "video not found";
const PART_MISSING = "part not found";
const NO_MATERIAL = "each part needs a song, a quoted video or a label";
const NEXT = 1;
const NO_PARTS = 0;
const PART_FIELDS = ["label", "bpm", "bars", "startSec", "endSec", "note", "comment"] as const;

const videoDetail = (id: number): Effect.Effect<VideoDetail, ToolError, CatalogDb> =>
  getVideo(id).pipe(orMissing(VIDEO_MISSING));

const referenceId = (
  reference: Readonly<{
    id: number | undefined;
    name: string | undefined;
    resolve: (name: string) => Effect.Effect<Resolved, ToolError, CatalogDb>;
  }>,
): Effect.Effect<Option.Option<Reference>, ToolError, CatalogDb> =>
  Option.fromUndefinedOr(reference.id).pipe(
    Option.match({
      onSome: (id) => Effect.succeedSome({ id, resolved: [] }),
      onNone: () =>
        Option.fromUndefinedOr(reference.name).pipe(
          Option.match({
            onNone: () => Effect.succeedNone,
            onSome: (name) =>
              reference.resolve(name).pipe(
                Effect.map((resolved) => ({ id: resolved.id, resolved: [resolved] })),
                Effect.asSome,
              ),
          }),
        ),
    }),
  );

const idOf = (reference: Option.Option<Reference>): number | null =>
  pipe(
    reference,
    Option.map(({ id }) => id),
    Option.getOrNull,
  );

const resolvedOf = (reference: Option.Option<Reference>): readonly Resolved[] =>
  Option.match(reference, { onNone: () => [], onSome: ({ resolved }) => resolved });

const materialOf = Effect.fn("mcp.part.material")(function* materialOf(input: Part) {
  const song = yield* referenceId({
    id: input.songId,
    name: input.songTitle,
    resolve: songByTitle,
  });
  const refVideo = yield* referenceId({
    id: input.refVideoId,
    name: input.refVideoTitle,
    resolve: videoByTitle,
  });
  return {
    songId: idOf(song),
    refVideoId: idOf(refVideo),
    resolved: [...resolvedOf(song), ...resolvedOf(refVideo)],
  };
});

const staffingOf = (
  role: StaffRole,
  names: readonly string[] | undefined,
): Effect.Effect<readonly Staffing[], ToolError, CatalogDb> =>
  Option.fromUndefinedOr(names).pipe(
    Option.match({
      onNone: () => Effect.succeed([]),
      onSome: (given) =>
        pipe(
          given,
          (items) => Effect.forEach(items, personByName, { concurrency: 1 }),
          Effect.map((resolved) => [
            {
              role,
              personIds: pipe(
                resolved,
                Arr.map(({ id }) => id),
              ),
              resolved,
            },
          ]),
        ),
    }),
  );

const staffingsOf = (input: Part): Effect.Effect<readonly Staffing[], ToolError, CatalogDb> =>
  Effect.all(
    [
      staffingOf("audio", input.audioStaff),
      staffingOf("video", input.videoStaff),
      staffingOf("other", input.staff),
    ],
    { concurrency: 1 },
  ).pipe(Effect.map(Arr.flatten));

const preparePart = Effect.fn("mcp.part.prepare")(function* preparePart(input: Part) {
  const { resolved, ...material } = yield* materialOf(input);
  const fields = Struct.pick(input, PART_FIELDS);
  if (material.songId === null && material.refVideoId === null && !("label" in fields)) {
    return yield* ToolError.make({ message: NO_MATERIAL });
  }
  const staff = yield* staffingsOf(input);
  const prepared: Prepared = {
    values: { ...fields, ...material },
    staff,
    resolved: [
      ...resolved,
      ...pipe(
        staff,
        Arr.flatMap((staffing) => staffing.resolved),
      ),
    ],
  };
  return prepared;
});

export const prepareParts = (
  parts: readonly Part[],
): Effect.Effect<readonly Prepared[], ToolError, CatalogDb> =>
  Effect.forEach(parts, preparePart, { concurrency: 1 });

const membersOf = (staff: readonly Staffing[]): readonly Member[] =>
  pipe(
    staff,
    Arr.flatMap(({ role, personIds }) =>
      pipe(
        personIds,
        Arr.map((personId) => ({ role, personId })),
      ),
    ),
  );

const staffInserts =
  (partId: number, staff: readonly Staffing[]): CatalogStatements =>
  (db) =>
    pipe(
      membersOf(staff),
      Arr.map((member) =>
        db
          .insert(partStaff)
          .values({ ...member, partId })
          .onConflictDoNothing(),
      ),
    );

const staffReplacements =
  (partId: number, staff: readonly Staffing[]): CatalogStatements =>
  (db) => [
    ...pipe(
      staff,
      Arr.map(({ role }) =>
        db.delete(partStaff).where(and(eq(partStaff.partId, partId), eq(partStaff.role, role))),
      ),
    ),
    ...staffInserts(partId, staff)(db),
  ];

export const partInserts =
  (placing: Placing): CatalogStatements =>
  (db) =>
    pipe(
      placing.parts,
      Arr.flatMap((prepared, index) => {
        const id = placing.lastId + index + NEXT;
        const position = placing.lastPosition + index + NEXT;
        return [
          db.insert(part).values({ ...prepared.values, id, videoId: placing.videoId, position }),
          ...staffInserts(id, prepared.staff)(db),
        ];
      }),
    );

const lastOf = (found: Last | undefined): number =>
  Option.fromUndefinedOr(found).pipe(
    Option.flatMap(({ last }) => Option.fromNullOr(last)),
    Option.getOrElse(() => NO_PARTS),
  );

export const lastPartId = query((db) =>
  db
    .select({ last: max(part.id) })
    .from(part)
    .get(),
).pipe(Effect.map(lastOf));

const writeAll = Effect.fn("mcp.parts.write")(function* writeAll(build: CatalogStatements) {
  const db = yield* CatalogDb;
  return yield* Arr.match(build(db), {
    onEmpty: () => Effect.void,
    onNonEmpty: (batch) => query(() => db.batch(batch)),
  });
});

const changedMaterial = Effect.fn("mcp.part.changedMaterial")(function* changedMaterial(
  input: Part,
) {
  const material = yield* materialOf(input);
  const song = Boolean.match("songId" in input || "songTitle" in input, {
    onFalse: () => ({}),
    onTrue: () => ({ songId: material.songId }),
  });
  const refVideo = Boolean.match("refVideoId" in input || "refVideoTitle" in input, {
    onFalse: () => ({}),
    onTrue: () => ({ refVideoId: material.refVideoId }),
  });
  return { ...song, ...refVideo };
});

export const updatePart = Effect.fn("mcp.part.update")(function* updatePart(
  input: PartChangesInput,
) {
  const found = yield* query((db) =>
    db.select({ videoId: part.videoId }).from(part).where(eq(part.id, input.id)).get(),
  );
  const { videoId } = yield* Effect.succeed(Option.fromUndefinedOr(found)).pipe(
    orMissing(PART_MISSING),
  );
  const patch = { ...Struct.pick(input, PART_FIELDS), ...(yield* changedMaterial(input)) };
  const staff = yield* staffingsOf(input);
  const changesPart = Arr.isReadonlyArrayNonEmpty(Struct.keys(patch));
  yield* writeAll((db) => [
    ...Boolean.match(changesPart, {
      onFalse: (): readonly Statement[] => [],
      onTrue: () => [db.update(part).set(patch).where(eq(part.id, input.id))],
    }),
    ...staffReplacements(input.id, staff)(db),
  ]);
  return yield* videoDetail(videoId);
});

export const deletePart = Effect.fn("mcp.part.delete")(function* deletePart(partId: number) {
  const deleted = yield* query((db) =>
    db.delete(part).where(eq(part.id, partId)).returning({ id: part.id }).get(),
  );
  return yield* Effect.succeed(Option.fromUndefinedOr(deleted)).pipe(orMissing(PART_MISSING));
});
