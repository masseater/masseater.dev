import { it } from "@effect/vitest";
import { Array as Arr, Schema } from "effect";
import { expect, test } from "vite-plus/test";

import { parseRpp } from "./parse.ts";

/** @hime5 rpp-kit.parse.test.long-chunk-lines */
const LONG_CHUNK_LINES = 100_000;

/** @hime5 rpp-kit.parse.test.long-chunk-timeout-ms */
const LONG_CHUNK_TIMEOUT_MS = 20_000;

/** @hime5 rpp-kit.parse.test.outcomes */
const OUTCOMES = ["ok", "error"];

/** @hime5 rpp-kit.parse.test.fuzz-seed */
const FUZZ_SEED = 20_261_129;

/** @hime5 rpp-kit.parse.test.long-chunk */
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
