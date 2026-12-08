import { Effect, Option } from "effect";
import type { MDXModule } from "mdx/types";
import { createElement } from "react";
import { expect, test } from "vite-plus/test";

import { bodyStore } from "./body-store.ts";
import type { BodyLoaders } from "./body-store.ts";

/** @hime5 entry-markdown.body-store.test.path */
const PATH = "/content/blogs/a.md";

const body = (): Promise<MDXModule> => Promise.resolve({ default: () => createElement("div") });

const loaders = (): BodyLoaders => ({ [PATH]: body });

test("ローダーの一覧は、本文を探すまで読まない", () => {
  const reads: string[] = [];
  const store = bodyStore(() => {
    reads.push("read");
    return loaders();
  });

  expect(reads).toStrictEqual([]);

  const first = Option.isSome(store.find("/content/blogs/a.md"));
  const second = Option.isSome(store.find("/content/blogs/a.md"));

  expect([first, second, reads]).toStrictEqual([true, true, ["read"]]);
});

test("読み込んだ本文を findLoaded が返す", () => {
  const store = bodyStore(loaders);
  const before = Option.isSome(store.findLoaded(PATH));
  const states = Effect.gen(function* states() {
    yield* store.preload(PATH);
    return [before, Option.isSome(store.findLoaded(PATH))];
  });
  return expect(Effect.runPromise(states)).resolves.toStrictEqual([false, true]);
});
