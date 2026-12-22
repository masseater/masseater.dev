import { twilogAccounts } from "@masseater.dev/repositories/oauth-targets";
import type { twilogTarget } from "@masseater.dev/repositories/oauth-targets";
import { Array as Arr, Effect, Option, Result, Schema, pipe } from "effect";
import { Base64Url } from "effect/encoding";

type TwilogAccount = Parameters<typeof twilogTarget>[0];

/** @hime5 twilog-mcp.search-cursor.first-page */
const FIRST_PAGE = 1;

/** @hime5 twilog-mcp.search-cursor.none-skipped */
const NONE_SKIPPED = 0;

/** @hime5 twilog-mcp.search-cursor.first-page-check */
const FIRST_PAGE_CHECK = Schema.isGreaterThanOrEqualTo(FIRST_PAGE);

/** @hime5 twilog-mcp.search-cursor.skip-check */
const SKIP_CHECK = Schema.isGreaterThanOrEqualTo(NONE_SKIPPED);

/** @hime5 twilog-mcp.search-cursor.cursor-position */
const CursorPosition = Schema.Struct({
  account: Schema.Literals(twilogAccounts()),
  page: Schema.Int.check(FIRST_PAGE_CHECK),
  skip: Schema.Int.check(SKIP_CHECK),
});

/** @hime5 twilog-mcp.search-cursor.positions */
const Positions = CursorPosition.pipe(Schema.Array, Schema.fromJsonString);

export type Position = typeof CursorPosition.Type;

export const startOf = (account: TwilogAccount): Position => ({
  account,
  page: FIRST_PAGE,
  skip: NONE_SKIPPED,
});

export const encodeCursor = (positions: readonly Position[]): Effect.Effect<string> =>
  Schema.encodeEffect(Positions)(positions).pipe(Effect.map(Base64Url.encode), Effect.orDie);

export const decodeCursor = (cursor: string): Option.Option<readonly Position[]> =>
  pipe(
    Base64Url.decodeString(cursor),
    Result.getSuccess,
    Option.flatMap((json) => Schema.decodeOption(Positions)(json)),
    Option.filter(
      (positions) =>
        Arr.dedupeWith(positions, (left, right) => left.account === right.account).length ===
        positions.length,
    ),
  );
