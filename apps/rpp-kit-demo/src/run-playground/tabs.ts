import { Option, Schema, pipe } from "effect";

/** @hime5 rpp-kit-demo.tabs.source-tabs */
export const SOURCE_TABS = ["main", "rpp"] as const;

/** @stability experimental */
export const SourceTab = Schema.Literals(SOURCE_TABS);

/** @stability experimental */
export type SourceTabValue = typeof SourceTab.Type;

/** @hime5 rpp-kit-demo.tabs.other */
const OTHER: Readonly<Record<SourceTabValue, SourceTabValue>> = { main: "rpp", rpp: "main" };

const other = (current: SourceTabValue): SourceTabValue => OTHER[current];

/** @hime5 rpp-kit-demo.tabs.keys */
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
