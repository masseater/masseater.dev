import { it } from "@effect/vitest";
import { Array as Arr, Schema } from "effect";
import { expect, test } from "vite-plus/test";

import { parseRpp } from "./parse.ts";

const LONG_CHUNK_LINES = 100_000;

const LONG_CHUNK_TIMEOUT_MS = 20_000;

const OUTCOMES = ["ok", "error"];

const FUZZ_SEED = 20_261_129;

const longChunk = `<REAPER_PROJECT 0.1 7.0 0
  <ITEM
${Arr.join(
  Arr.makeBy(LONG_CHUNK_LINES, (index) => `    E ${index} 90 3c 64`),
  "\n",
)}
  >
>
`;

test(
  "十万行もの 1 つの塊も、行の数に比例する時間で読む",
  () => {
    const parsed = parseRpp(longChunk);

    expect(parsed.status).toBe("ok");
  },
  LONG_CHUNK_TIMEOUT_MS,
);

it.prop(
  "どんな文字列を渡しても、例外を投げずに ok か error を返す",
  { source: Schema.String },
  ({ source }) => {
    const parsed = parseRpp(source);
    return Arr.contains(OUTCOMES, parsed.status);
  },
  { arbitrary: { seed: FUZZ_SEED, runs: 500 } },
);
