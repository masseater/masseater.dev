import { Array as Arr, pipe } from "effect";
import { expect, it } from "vite-plus/test";

import { patternsOf } from "./private-name-patterns.ts";

const names = (repository: Readonly<{ name: string; ordinary: boolean }>, line: string): boolean =>
  pipe(
    patternsOf(repository),
    Arr.some((pattern) => new RegExp(pattern, "iu").test(line)),
  );

it.each([
  ["https://github.com/masseater/secret", true],
  ["masseater/secret", true],
  ["repos/masseater/secret/pulls", true],
  ["Masseater/Secret#12", true],
  ["masseater/secret-garden", false],
  ["@r_masseater/secret", false],
  ["a secret", false],
])("reads %j of a one-word name as %j", (line, found) => {
  expect(names({ name: "secret", ordinary: false }, line)).toBe(found);
});

it.each([
  ["masseater/hidden-place", true],
  ["@r_masseater/hidden-place", true],
  ["the hidden_place repository", true],
  ["HiddenPlace", true],
  ["unhidden-place", false],
])("reads %j of a name of two words as %j", (line, found) => {
  expect(names({ name: "hidden-place", ordinary: false }, line)).toBe(found);
});

it.each([
  ["https://github.com/masseater/daily-notes", true],
  ["Masseater/Daily-Notes#12", true],
  ["https://docs.example.com/en/daily-notes", false],
  ["the daily_notes page", false],
])("reads %j of an ordinary name as %j", (line, found) => {
  expect(names({ name: "daily-notes", ordinary: true }, line)).toBe(found);
});
