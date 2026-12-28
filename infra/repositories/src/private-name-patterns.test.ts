import { Array as Arr, pipe } from "effect";
import { expect, it } from "vite-plus/test";

import { patternsOf } from "./private-name-patterns.ts";

const names = (name: string, line: string): boolean =>
  pipe(
    patternsOf(name),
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
  expect(names("secret", line)).toBe(found);
});

it.each([
  ["masseater/hidden-place", true],
  ["@r_masseater/hidden-place", true],
  ["the hidden_place repository", true],
  ["HiddenPlace", true],
  ["unhidden-place", false],
])("reads %j of a name of two words as %j", (line, found) => {
  expect(names("hidden-place", line)).toBe(found);
});
