import { Option, pipe } from "effect";

import { NOT_RETRACTED, READ_RECORD } from "#/db/index.ts";
import type { Source } from "#/db/index.ts";

import { factStateOf } from "./life-entry.ts";
import type { Entry, FactState } from "./life-entry.ts";
import { refOf, timesOut } from "./life-record.ts";
import type { Body } from "./life-record.ts";

/** @hime5 watashi-mcp.life-record.life-item.retracted */
type Retracted = Readonly<{ retracted?: Readonly<{ at: string; reason: string }> }>;

/** @hime5 watashi-mcp.life-record.life-item.stated */
type Stated = Readonly<{ state?: FactState }>;

/** @hime5 watashi-mcp.life-record.life-item.life-item */
export type LifeItem = Body & Readonly<{ ref: string; source: Source }> & Stated & Retracted;

const retractedOf = ({ row }: Entry): Retracted =>
  pipe(
    Option.liftPredicate(row.retractedAt, (at) => at !== NOT_RETRACTED),
    Option.match({
      onNone: () => ({}),
      onSome: (at) => ({ retracted: { at, reason: row.retractReason } }),
    }),
  );

const stateOf = (entry: Entry, today: string): Stated => {
  if (entry.row.record === READ_RECORD.profileFact) {
    return { state: factStateOf(today)(entry) };
  }
  return {};
};

export const itemOf =
  (today: string) =>
  (entry: Entry): LifeItem => ({
    ref: refOf(entry.row),
    source: entry.row.source,
    ...timesOut(entry.row.record)(entry.body),
    ...stateOf(entry, today),
    ...retractedOf(entry),
  });
