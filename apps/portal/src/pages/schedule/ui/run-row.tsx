import type { ScheduleRun } from "@masseater.dev/portal-protocol";
import { Array as Arr, Option, pipe } from "effect";
import type { ReactNode } from "react";

import { RUN_LABELS, minuteOf, stateOf } from "#/entities/schedule/index.ts";
import { Row } from "#/shared/ui/index.ts";

const TEXT = {
  manual: "手動",
  taken: "取り出し",
  replied: "返信",
  thread: "スレッド",
  reply: "返信の本文",
} as const;

const stamp =
  (label: string) =>
  (at: number): string =>
    `${label} ${minuteOf(at)}`;

const stampOf = (label: string, at: number | null): Option.Option<string> =>
  pipe(Option.fromNullOr(at), Option.map(stamp(label)));

const times = ({ takenAt, repliedAt }: ScheduleRun): string =>
  pipe(
    [stampOf(TEXT.taken, takenAt), stampOf(TEXT.replied, repliedAt)],
    Arr.getSomes,
    Arr.join(" / "),
  );

const threadLink = (url: string): ReactNode => (
  <a className="text-link underline underline-offset-3" href={url}>
    {TEXT.thread}
  </a>
);

const replyOf = (reply: string): ReactNode => (
  <details>
    <summary className="text-muted-foreground cursor-pointer text-sm">{TEXT.reply}</summary>
    <p className="mt-2 text-sm break-words whitespace-pre-wrap">{reply}</p>
  </details>
);

const slotOf = ({ slot, createdAt }: ScheduleRun): number =>
  pipe(
    Option.fromNullOr(slot),
    Option.getOrElse(() => createdAt),
  );

export const RunRow = ({ run }: Readonly<{ run: ScheduleRun }>): ReactNode => {
  const state = stateOf(run);
  return (
    <Row lead={minuteOf(slotOf(run))}>
      <div className="flex flex-wrap items-baseline gap-x-3">
        <span className="data-[state=waiting]:text-destructive font-bold" data-state={state}>
          {RUN_LABELS[state]}
        </span>
        {run.slot === null && <span className="text-muted-foreground text-xs">{TEXT.manual}</span>}
        <span className="text-muted-foreground text-xs tabular-nums">{times(run)}</span>
        {pipe(Option.fromNullOr(run.threadUrl), Option.map(threadLink), Option.getOrNull)}
      </div>
      {pipe(Option.fromNullOr(run.reply), Option.map(replyOf), Option.getOrNull)}
    </Row>
  );
};
