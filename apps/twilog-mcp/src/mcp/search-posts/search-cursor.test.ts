import { it } from "@effect/vitest";
import { twilogAccounts } from "@masseater.dev/repositories/oauth-targets";
import { Array as Arr, Effect, Option, Schema, pipe } from "effect";
import { Base64Url } from "effect/encoding";
import { expect } from "vite-plus/test";

import { decodeCursor, encodeCursor } from "./search-cursor.ts";

/** @hime5 twilog-mcp.search-cursor.test.fuzz-seed */
const FUZZ_SEED = 20_261_129;

/** @hime5 twilog-mcp.search-cursor.test.fuzz-runs */
const FUZZ_RUNS = 300;

/** @hime5 twilog-mcp.search-cursor.test.repeated */
const REPEATED = 50;

/** @hime5 twilog-mcp.search-cursor.test.start-page */
const START_PAGE = 1;

/** @hime5 twilog-mcp.search-cursor.test.no-skip */
const NO_SKIP = 0;

/** @hime5 twilog-mcp.search-cursor.test.account */
const ACCOUNT = pipe(twilogAccounts(), Arr.headNonEmpty);

const positionText = (account: string, page: string, skip: string): string =>
  `{"account":"${account}","page":${page},"skip":${skip}}`;

const cursorOfTexts = (positions: readonly string[]): string =>
  Base64Url.encode(`[${Arr.join(positions, ",")}]`);

it.effect("encodes positions and decodes the same positions", () =>
  Effect.gen(function* roundTrip() {
    const positions = [{ account: ACCOUNT, page: 3, skip: 7 }];
    const cursor = yield* encodeCursor(positions);

    expect(decodeCursor(cursor)).toStrictEqual(Option.some(positions));
  }),
);

it.each([
  positionText(ACCOUNT, "0", "0"),
  positionText(ACCOUNT, "-1", "0"),
  positionText(ACCOUNT, "1", "-1"),
  positionText(ACCOUNT, "1.5", "0"),
  positionText("nobody", "1", "0"),
])("refuses a position with a page or skip that cannot exist: %s", (position) => {
  expect(decodeCursor(cursorOfTexts([position]))).toStrictEqual(Option.none());
});

it("refuses a cursor that repeats an account, which would fan out upstream requests", () => {
  const repeated = Arr.makeBy(REPEATED, () => positionText(ACCOUNT, "1", "0"));

  expect(decodeCursor(cursorOfTexts(repeated))).toStrictEqual(Option.none());
});

it.prop(
  "returns none or positions that can be searched, for any string",
  { cursor: Schema.String },
  ({ cursor }) =>
    pipe(
      decodeCursor(cursor),
      Option.match({
        onNone: () => true,
        onSome: Arr.every(({ page, skip }) => page >= START_PAGE && skip >= NO_SKIP),
      }),
    ),
  { arbitrary: { seed: FUZZ_SEED, runs: FUZZ_RUNS } },
);
