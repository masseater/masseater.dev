import { Option, Schema, pipe } from "effect";

/** @hime5 rpp-kit-demo.tabs.source-tab-by-name */
const SOURCE_TAB = { main: "main", rpp: "rpp" } as const;

export const SOURCE_TABS = [SOURCE_TAB.main, SOURCE_TAB.rpp] as const;

/** @stability experimental */
export const SourceTab = Schema.Literals(SOURCE_TABS);

/** @stability experimental */
export type SourceTabValue = typeof SourceTab.Type;

/** @hime5 rpp-kit-demo.tabs.other */
const OTHER: Readonly<Record<SourceTabValue, SourceTabValue>> = {
  [SOURCE_TAB.main]: SOURCE_TAB.rpp,
  [SOURCE_TAB.rpp]: SOURCE_TAB.main,
};

const other = (current: SourceTabValue): SourceTabValue => OTHER[current];

/** @hime5 rpp-kit-demo.tabs.keys */
const KEYS: ReadonlyMap<string, (current: SourceTabValue) => SourceTabValue> = new Map([
  ["ArrowLeft", other],
  ["ArrowRight", other],
  ["Home", (): SourceTabValue => SOURCE_TAB.main],
  ["End", (): SourceTabValue => SOURCE_TAB.rpp],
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
