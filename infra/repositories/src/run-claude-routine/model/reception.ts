import { Array as Arr, Effect, Option, Order, Record as Rec, Schema, pipe } from "effect";

import { readRow, swapRow } from "#/api/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";

/** @hime5 repositories.reception.row */
const ROW = "claude_routine_reception";

/** @hime5 repositories.reception.first-account */
const FIRST_ACCOUNT = "scheduled-tasks";

/** @hime5 repositories.reception.never */
const NEVER = 0;

/** @hime5 repositories.reception.one */
const ONE = 1;

/** @hime5 repositories.reception.account */
const Account = Schema.Struct({ firedAt: Schema.Finite, restsUntil: Schema.Finite });

/** @hime5 repositories.reception.wake */
const Wake = Schema.Struct({
  firedTo: Schema.NullOr(Schema.String),
  at: Schema.Finite,
  unanswered: Schema.Finite,
});

/** @hime5 repositories.reception.reception */
const Reception = Schema.Struct({
  accounts: Schema.Record(Schema.String, Account),
  wake: Schema.NullOr(Wake),
});

/** @hime5 repositories.reception.reception-type */
export type ReceptionState = typeof Reception.Type;

/** @hime5 repositories.reception.reception-json */
const ReceptionJson = Schema.fromJsonString(Reception);

/** @hime5 repositories.reception.fresh */
const FRESH = { firedAt: NEVER, restsUntil: NEVER } as const;

/** @hime5 repositories.reception.initial */
const INITIAL: ReceptionState = { accounts: { [FIRST_ACCOUNT]: FRESH }, wake: null };

const decoded = (raw: Option.Option<string>): Effect.Effect<ReceptionState> =>
  Option.match(raw, {
    onNone: () => Effect.succeed(INITIAL),
    onSome: (json) => Schema.decodeEffect(ReceptionJson)(json).pipe(Effect.orDie),
  });

export const readReception = (env: AppStoreEnv): Effect.Effect<ReceptionState> =>
  readRow({ env, name: ROW }).pipe(Effect.flatMap(decoded));

export const changeReception = (
  env: AppStoreEnv,
  change: (state: ReceptionState) => ReceptionState,
): Effect.Effect<void> =>
  Effect.gen(function* swapReception() {
    const expected = yield* readRow({ env, name: ROW });
    const state = yield* decoded(expected);
    const value = yield* Schema.encodeEffect(ReceptionJson)(change(state)).pipe(Effect.orDie);
    return yield* swapRow({ env, name: ROW, expected, value });
  }).pipe(Effect.repeat({ until: (swapped) => swapped }), Effect.asVoid);

const accountOf = ({ accounts }: ReceptionState, name: string): typeof Account.Type =>
  Option.getOrElse(Rec.get(accounts, name), () => FRESH);

export const openAccounts = ({ accounts }: ReceptionState, now: number): readonly string[] =>
  pipe(
    Rec.toEntries(accounts),
    Arr.filter(([, { restsUntil }]) => restsUntil <= now),
    Arr.sortWith(([, { firedAt }]) => firedAt, Order.Number),
    Arr.map(([name]) => name),
  );

export const opened =
  (name: string) =>
  (state: ReceptionState): ReceptionState => ({
    ...state,
    accounts: {
      ...state.accounts,
      [name]: { ...accountOf(state, name), restsUntil: NEVER },
    },
  });

export const rested =
  (name: string, restsUntil: number) =>
  (state: ReceptionState): ReceptionState => ({
    ...state,
    accounts: { ...state.accounts, [name]: { ...accountOf(state, name), restsUntil } },
  });

/** @hime5 repositories.reception.attempt */
export type Attempt = Readonly<{ at: number; unanswered: number }>;

export const fired =
  (name: string, { at, unanswered }: Attempt) =>
  (state: ReceptionState): ReceptionState => ({
    accounts: { ...state.accounts, [name]: { firedAt: at, restsUntil: NEVER } },
    wake: { firedTo: name, at, unanswered },
  });

export const held =
  ({ at, unanswered }: Attempt) =>
  (state: ReceptionState): ReceptionState => ({
    ...state,
    wake: { firedTo: null, at, unanswered },
  });

export const dropped = (state: ReceptionState): ReceptionState => ({ ...state, wake: null });

export const answered =
  (name: string) =>
  (state: ReceptionState): ReceptionState => {
    const awake = opened(name)(state);
    if (state.wake?.firedTo === name) {
      return dropped(awake);
    }
    return awake;
  };

export const unansweredAfter = ({ unanswered }: Attempt): number => unanswered + ONE;
