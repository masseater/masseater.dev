import { expect, it } from "vite-plus/test";

import { selectEntries } from "./select-entries.ts";

/** @hime5 repository-ci.select-entries.test.entries */
const ENTRIES = [{ name: "monkey-test" }, { name: "work-metrics" }];

it("keeps every entry when no name is given", () => {
  expect(selectEntries(ENTRIES, "")).toStrictEqual(ENTRIES);
});

it("keeps only the entry with the given name", () => {
  expect(selectEntries(ENTRIES, "monkey-test")).toStrictEqual([{ name: "monkey-test" }]);
});

it("keeps nothing for a name that no entry has", () => {
  expect(selectEntries(ENTRIES, "monkey")).toStrictEqual([]);
});
