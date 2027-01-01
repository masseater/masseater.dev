import { Array as Arr, Option, Predicate, Record as Rec, pipe } from "effect";

import type { LifeRow } from "#/db/index.ts";

import { NONE } from "./life-record.ts";
import type { Body } from "./life-record.ts";

/** @hime5 watashi-mcp.life-record.life-entry.entry */
export type Entry = Readonly<{ row: LifeRow; body: Body }>;

/** @hime5 watashi-mcp.life-record.life-entry.fact-state */
export type FactState = "current" | "upcoming" | "ended";

const isList = (value: unknown): value is readonly unknown[] => Arr.isArray(value);

export const stringsAt =
  (key: string) =>
  (body: Body): readonly string[] =>
    pipe(
      Rec.get(body, key),
      Option.filter(isList),
      Option.map(Arr.filter(Predicate.isString)),
      Option.getOrElse((): readonly string[] => []),
    );

export const factStateOf =
  (today: string) =>
  ({ row }: Entry): FactState => {
    if (row.dayStart > today) {
      return "upcoming";
    }
    if (row.dayEnd !== NONE && row.dayEnd <= today) {
      return "ended";
    }
    return "current";
  };

export const ofRecord =
  (record: string) =>
  (entry: Entry): boolean =>
    entry.row.record === record;
