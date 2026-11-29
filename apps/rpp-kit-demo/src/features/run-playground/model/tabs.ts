import { Option, Schema, pipe } from "effect";

/** @stability experimental */
export const SourceTab = Schema.Literals(["main", "rpp"]);

/** @stability experimental */
export type SourceTabValue = typeof SourceTab.Type;

const OTHER: Readonly<Record<SourceTabValue, SourceTabValue>> = { main: "rpp", rpp: "main" };

const other = (current: SourceTabValue): SourceTabValue => OTHER[current];

const KEYS: ReadonlyMap<string, (current: SourceTabValue) => SourceTabValue> = new Map([
  ["ArrowLeft", other],
  ["ArrowRight", other],
  ["Home", (): SourceTabValue => "main"],
  ["End", (): SourceTabValue => "rpp"],
]);

/** @stability experimental */
export const tabAfterKey = ({
  key,
  current,
}: Readonly<{ key: string; current: SourceTabValue }>): Option.Option<SourceTabValue> =>
  pipe(
    Option.fromNullishOr(KEYS.get(key)),
    Option.map((step) => step(current)),
  );
