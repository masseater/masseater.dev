import { Array as Arr, Option, Order, pipe } from "effect";

import type { Block, Project, Request } from "./docs.ts";

/** @hime5 nembrook.timeline.none */
const NONE = 0;

/** @hime5 nembrook.timeline.one */
const ONE = 1;

/** @hime5 nembrook.timeline.base-layer */
const BASE_LAYER = 0;

/** @hime5 nembrook.timeline.beats-per-bar */
const BEATS_PER_BAR = 4;

/** @hime5 nembrook.timeline.seconds-per-minute */
const SECONDS_PER_MINUTE = 60;

/** @hime5 nembrook.timeline.open */
const OPEN = "open";

/** @hime5 nembrook.project.timeline.seam */
export interface Seam {
  readonly id: string;
  readonly before: Block;
  readonly after: Block;
  readonly at: number;
}

const byAt = Order.mapInput(Order.Number, (block: Block) => block.at);

export const endOf = (block: Block): number => block.at + block.bars;

const highest = (values: readonly number[], floor: number): number =>
  pipe(values, Arr.append(floor), Arr.max(Order.Number));

export const totalBars = (blocks: readonly Block[]): number =>
  highest(pipe(blocks, Arr.map(endOf)), NONE);

export const barsToSeconds = ({ bars, bpm }: Readonly<{ bars: number; bpm: number }>): number =>
  (bars * BEATS_PER_BAR * SECONDS_PER_MINUTE) / bpm;

export const layerCount = ({
  project,
  blocks,
}: Readonly<{ project: Pick<Project, "layers">; blocks: readonly Block[] }>): number =>
  highest(
    pipe(
      blocks,
      Arr.map((block) => block.layer + ONE),
    ),
    Math.max(project.layers ?? ONE, ONE),
  );

export const baseRow = (blocks: readonly Block[]): readonly Block[] =>
  pipe(
    blocks,
    Arr.filter((block) => block.layer === BASE_LAYER),
    Arr.sortBy(byAt),
  );

export const seamsOf = (blocks: readonly Block[]): readonly Seam[] => {
  const row = baseRow(blocks);
  return pipe(
    row,
    Arr.zip(Arr.drop(row, ONE)),
    Arr.filter(([before, after]) => endOf(before) === after.at),
    Arr.map(([before, after]) => ({
      id: `${before.id}_${after.id}`,
      before,
      after,
      at: after.at,
    })),
  );
};

const spanOf = (found: Arr.NonEmptyReadonlyArray<Block>): string => {
  const first = pipe(
    found,
    Arr.map((block) => block.at),
    Arr.min(Order.Number),
  );
  const last = pipe(found, Arr.map(endOf), Arr.max(Order.Number));
  return `${first + ONE}–${last}`;
};

export const placedBars = ({
  blocks,
  from,
}: Readonly<{ blocks: readonly Block[]; from: string }>): Option.Option<string> =>
  pipe(
    blocks,
    Arr.filter((block) => block.from === from),
    Arr.match({ onEmpty: () => Option.none(), onNonEmpty: (found) => Option.some(spanOf(found)) }),
  );

const refers = (request: Request, ref: Option.Option<string>): boolean =>
  Option.match(ref, { onNone: () => true, onSome: (wanted) => request.ref === wanted });

export const waitingRequests = ({
  requests,
  kind,
}: Readonly<{ requests: readonly Request[]; kind: string }>): readonly Request[] =>
  pipe(
    requests,
    Arr.filter((request) => request.kind === kind && request.state === OPEN),
  );

export const openRequest = ({
  requests,
  kind,
  ref,
}: Readonly<{
  requests: readonly Request[];
  kind: string;
  ref: Option.Option<string>;
}>): Option.Option<Request> =>
  pipe(
    waitingRequests({ requests, kind }),
    Arr.findFirst((request) => refers(request, ref)),
  );
