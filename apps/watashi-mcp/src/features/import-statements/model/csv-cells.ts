import { groupsOf } from "@r_masseater/masseater-utils/text";
import { DateTime, Option, String as Str, pipe } from "effect";

const DATE_PARTS = /^(?<year>\d{4})[/.\-年](?<month>\d{1,2})[/.\-月](?<day>\d{1,2})日?$/u;

const COMPACT_DATE = /^(?<year>\d{4})(?<month>\d{2})(?<day>\d{2})$/u;

const INTEGER = /^-?\d+$/u;

const MINUS_MARK = /^[▲△]/u;

const NOISE = /[\s,¥\\円]/gu;

const PART_WIDTH = 2;

const DECIMAL = 10;

const NEGATIVE = -1;

const POSITIVE = 1;

const ZERO = 0;

export const clean = (cell: string): string => pipe(cell, Str.normalize("NFKC"), Str.trim);

const datePartsOf = (cell: string): Option.Option<Readonly<Partial<Record<string, string>>>> =>
  Option.orElse(groupsOf(DATE_PARTS)(cell), () => groupsOf(COMPACT_DATE)(cell));

const isoOf = (groups: Readonly<Partial<Record<string, string>>>): string => {
  const part = (name: string): string => pipe(groups[name] ?? "", Str.padStart(PART_WIDTH, "0"));
  return `${groups["year"] ?? ""}-${part("month")}-${part("day")}`;
};

export const dateOf = (cell: string): Option.Option<string> =>
  pipe(
    datePartsOf(cell),
    Option.map(isoOf),
    Option.filter((iso) =>
      pipe(DateTime.make(iso), Option.map(DateTime.formatIsoDateUtc), Option.contains(iso)),
    ),
  );

const signOf = (cell: string): number =>
  Option.match(Str.match(MINUS_MARK)(cell), { onNone: () => POSITIVE, onSome: () => NEGATIVE });

export const amountOf = (cell: string): Option.Option<number> =>
  pipe(
    cell,
    Str.replace(MINUS_MARK, ""),
    Str.replaceAll(NOISE, ""),
    Option.liftPredicate((digits: string) => INTEGER.test(digits)),
    Option.map((digits) => Number.parseInt(digits, DECIMAL) * signOf(cell)),
  );

export const optionalAmountOf = (cell: string): Option.Option<number> =>
  Option.match(Option.liftPredicate(cell, Str.isNonEmpty), {
    onNone: () => Option.some(ZERO),
    onSome: amountOf,
  });
