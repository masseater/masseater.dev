import { clock } from "@r_masseater/quinvaro";
import { Array as Arr, Option, String as Str, pipe } from "effect";
import { AsyncResult } from "effect/reactivity";

import type { DocWrite } from "#/api/index.ts";
import { signed } from "#/format.ts";
import { saveJoinNote, seamsOf } from "#/project/index.ts";
import type { Block, JoinKind, JoinNote, Project, Seam, Work } from "#/project/index.ts";
import type { Library, Song } from "#/song/index.ts";

import { sourceSeconds } from "./grid.ts";
import type { TimelineModel } from "./messages.ts";

/** @hime5 nembrook.seams.start */
const START = 0;

/** @hime5 nembrook.seams.next */
const NEXT = 1;

/** @hime5 nembrook.seams.kind-names */
export const KIND_NAMES = {
  cut: "切る",
  stack: "重ねる",
  borrow: "メロディを借りる",
  modulate: "転調する",
} as const;

/** @hime5 nembrook.timeline.model.seams.crossing */
export interface Crossing {
  readonly seam: Seam;
  readonly out: Song;
  readonly into: Song;
  readonly note: JoinNote;
}

export const noteOf = ({
  joins,
  id,
}: Readonly<{ joins: readonly JoinNote[]; id: string }>): JoinNote =>
  pipe(
    joins,
    Arr.findFirst((note) => note.id === id),
    Option.getOrElse(() => ({ id, kind: "cut", memo: "" }) as const),
  );

/** @stability experimental */
export const memoOf = ({
  model,
  note,
}: Readonly<{ model: Pick<TimelineModel, "memo" | "memoFor">; note: JoinNote }>): string => {
  if (model.memoFor === note.id) {
    return model.memo;
  }
  return note.memo;
};

/**
 * @stability experimental
 * @hime5 nembrook.timeline.model.seams.note-step
 */
export interface NoteStep {
  readonly queries: { readonly work: AsyncResult.AsyncResult<Work> };
  readonly model: Pick<TimelineModel, "memo" | "memoFor">;
  readonly props: { readonly project: Project };
}

/** @stability experimental */
export const noteWrites = ({
  step,
  id,
  kind,
}: Readonly<{
  step: NoteStep;
  id: string;
  kind: Option.Option<JoinKind>;
}>): readonly DocWrite[] =>
  pipe(
    AsyncResult.value(step.queries.work),
    Option.map((work) => noteOf({ joins: work.joins, id })),
    Option.map((note) =>
      saveJoinNote({
        project: step.props.project.id,
        note: {
          id,
          kind: Option.getOrElse(kind, () => note.kind),
          memo: memoOf({ model: step.model, note }),
        },
      }),
    ),
    Option.toArray,
  );

export const crossingOf = ({
  library,
  blocks,
  joins,
  id,
}: Readonly<{
  library: Library;
  blocks: readonly Block[];
  joins: readonly JoinNote[];
  id: string;
}>): Option.Option<Crossing> => {
  const seam = pipe(
    seamsOf(blocks),
    Arr.findFirst((candidate) => candidate.id === id),
  );
  const out = pipe(
    seam,
    Option.flatMap((found) => library.lookup(found.before.song)),
  );
  const into = pipe(
    seam,
    Option.flatMap((found) => library.lookup(found.after.song)),
  );
  return Option.all({ seam, out, into, note: Option.some(noteOf({ joins, id })) });
};

export const leavingAt = ({ seam, out }: Pick<Crossing, "out" | "seam">): string =>
  clock(sourceSeconds({ block: seam.before, song: out, offset: seam.before.bars }));

export const enteringAt = ({ seam, into }: Pick<Crossing, "into" | "seam">): string =>
  clock(sourceSeconds({ block: seam.after, song: into, offset: START }));

export const prototypeText = ({
  crossing,
  memo,
}: Readonly<{ crossing: Crossing; memo: string }>): string => {
  const { seam, out, into, note } = crossing;
  const leaving = `${out.title} ${leavingAt(crossing)}（移調 ${signed(seam.before.shift)}）`;
  const entering = `${into.title} ${enteringAt(crossing)}（移調 ${signed(seam.after.shift)}）`;
  const place = `小節 ${seam.at} と ${seam.at + NEXT} の間`;
  const noted = pipe(
    Option.some(memo),
    Option.filter(Str.isNonEmpty),
    Option.map((text) => `メモ: ${text}`),
    Option.getOrElse(() => ""),
  );
  return `つなぎの試作を頼む。${leaving}から ${entering}へ、${place}。つなぎ方は「${KIND_NAMES[note.kind]}」。${noted}`;
};
