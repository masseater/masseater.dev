import { TWILOG_ACCOUNTS } from "@masseater.dev/repositories/oauth-targets";
import type { TwilogAccount } from "@masseater.dev/repositories/oauth-targets";
import { Array as Arr, Effect, Option, Result, Schema, pipe } from "effect";
import { Base64Url } from "effect/encoding";

const FIRST_PAGE = 1;

const NONE_SKIPPED = 0;

const CursorPosition = Schema.Struct({
  account: Schema.Literals(TWILOG_ACCOUNTS),
  page: Schema.Int,
  skip: Schema.Int,
});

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
  );

export const positionOf =
  (positions: readonly Position[]) =>
  (account: TwilogAccount): Option.Option<Position> =>
    Arr.findFirst(positions, (position) => position.account === account);
