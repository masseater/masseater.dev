import { expect, it } from "vite-plus/test";

import { selectEntries } from "./select-entries.ts";

const ENTRIES = [{ key: "monkey-test" }, { key: "mosaic-miku" }, { key: "mosaic-rin" }];

it("keeps every entry when no key is given", () => {
  expect(selectEntries(ENTRIES, "")).toStrictEqual(ENTRIES);
});

it("keeps only the entry with the given key", () => {
  expect(selectEntries(ENTRIES, "monkey-test")).toStrictEqual([{ key: "monkey-test" }]);
});

it("keeps nothing for a key that no entry has", () => {
  expect(selectEntries(ENTRIES, "mosaic")).toStrictEqual([]);
});
