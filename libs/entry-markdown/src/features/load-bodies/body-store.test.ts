import { Effect, Option } from "effect";
import { expect, test } from "vite-plus/test";

import { bodyStore } from "./body-store.ts";

const PATH = "/content/blogs/a.md";

test("ローダーの一覧は、本文を探すまで読まない", () => {
  let reads = 0;
  const store = bodyStore(() => {
    reads += 1;
    return { [PATH]: () => Promise.resolve({ default: () => null }) };
  });
  expect(reads).toBe(0);
  expect(Option.isSome(store.find(PATH))).toBe(true);
  store.find(PATH);
  expect(reads).toBe(1);
});

test("読み込んだ本文を findLoaded が返す", async () => {
  const store = bodyStore(() => ({ [PATH]: () => Promise.resolve({ default: () => null }) }));
  expect(Option.isNone(store.findLoaded(PATH))).toBe(true);
  await Effect.runPromise(store.preload(PATH));
  expect(Option.isSome(store.findLoaded(PATH))).toBe(true);
});
