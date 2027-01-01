import { Array as Arr, Duration, Effect, Option, Order, Record as Rec, Schema, pipe } from "effect";

import { readRow, swapRow } from "#/api/index.ts";
import type { AppStoreEnv } from "#/api/index.ts";

import { Usage, isFull, usedOf } from "./usage.ts";

/** @hime5 repositories.reception.row */
const ROW = "claude_routine_reception";

/** @hime5 repositories.reception.first-account */
const FIRST_ACCOUNT = "scheduled-tasks";

/** @hime5 repositories.reception.never */
const NEVER = 0;

/** @hime5 repositories.reception.fresh-limit */
const FRESH_LIMIT = Duration.toMillis(Duration.fromInputUnsafe("10 minutes"));

/** @hime5 repositories.reception.account */
const Account = Schema.Struct({
  firedAt: Schema.Finite,
  restsUntil: Schema.Finite,
  usage: Schema.OptionFromNullOr(Usage),
});

/** @hime5 repositories.reception.wake */
const Wake = Schema.Struct({
  firedTo: Schema.OptionFromNullOr(Schema.String),
  at: Schema.Finite,
  unanswered: Schema.Finite,
});

/** @hime5 repositories.reception.reception */
const Reception = Schema.Struct({
  accounts: Schema.Record(Schema.String, Account),
  wake: Schema.OptionFromNullOr(Wake),
});

export type ReceptionState = typeof Reception.Type;

/** @hime5 repositories.reception.reception-json */
const ReceptionJson = Schema.fromJsonString(Reception);

/** @hime5 repositories.reception.fresh */
const FRESH = {
  firedAt: NEVER,
  restsUntil: NEVER,
  usage: Option.none(),
} as const satisfies typeof Account.Type;

/** @hime5 repositories.reception.unfired */
const UNFIRED = { firedTo: Option.none() } as const;

/** @hime5 repositories.reception.initial */
const INITIAL: ReceptionState = { accounts: { [FIRST_ACCOUNT]: FRESH }, wake: Option.none() };

const decoded = (raw: Option.Option<string>): Effect.Effect<ReceptionState> =>
  Option.match(raw, {
    onNone: () => Effect.succeed(INITIAL),
    onSome: (json) => Schema.decodeEffect(ReceptionJson)(json).pipe(Effect.orDie),
  });

export const readReception = (env: AppStoreEnv): Effect.Effect<ReceptionState> =>
  readRow({ env, name: ROW }).pipe(Effect.flatMap(decoded));

/** @hime5 repositories.reception.change */
type Change = (state: ReceptionState) => Option.Option<ReceptionState>;

/** @hime5 repositories.reception.attempted */
type Attempted = "changed" | "refused" | "raced";

const attemptChange = (env: AppStoreEnv, change: Change): Effect.Effect<Attempted> =>
  Effect.gen(function* swapReception() {
    const expected = yield* readRow({ env, name: ROW });
    const state = yield* decoded(expected);
    const next = change(state);
    if (Option.isNone(next)) {
      return "refused";
    }
    const value = yield* Schema.encodeEffect(ReceptionJson)(next.value).pipe(Effect.orDie);
    const isSwapped = yield* swapRow({ env, name: ROW, expected, value });
    if (isSwapped) {
      return "changed";
    }
    return "raced";
  });

export const tryReception = (env: AppStoreEnv, change: Change): Effect.Effect<boolean> =>
  attemptChange(env, change).pipe(
    Effect.repeat({ until: (attempted) => attempted !== "raced" }),
    Effect.map((attempted) => attempted === "changed"),
  );

export const changeReception = (
  env: AppStoreEnv,
  change: (state: ReceptionState) => ReceptionState,
): Effect.Effect<void> =>
  tryReception(env, (state) => Option.some(change(state))).pipe(Effect.asVoid);

const accountOf = ({ accounts }: ReceptionState, name: string): typeof Account.Type =>
  Option.getOrElse(Rec.get(accounts, name), () => FRESH);

const withAccount = (
  state: ReceptionState,
  name: string,
  changed: Partial<typeof Account.Type>,
): ReceptionState => ({
  ...state,
  accounts: { ...state.accounts, [name]: { ...accountOf(state, name), ...changed } },
});

export const openAccounts = ({ accounts }: ReceptionState, now: number): readonly string[] =>
  pipe(
    Rec.toEntries(accounts),
    Arr.filter(([, { restsUntil, usage }]) => restsUntil <= now && !isFull(usage, now)),
    Arr.sortWith(([, { firedAt }]) => firedAt, Order.Number),
    Arr.sortWith(([, { usage }]) => usedOf(usage, now), Order.Number),
    Arr.map(([name]) => name),
  );

type WakeValue = typeof Wake.Type;

const unclaimedIn = ({ wake }: ReceptionState): Option.Option<WakeValue> =>
  pipe(
    wake,
    Option.filter(({ firedTo }) => Option.isNone(firedTo)),
  );

const isUnclaimed = (state: ReceptionState): boolean => Option.isSome(unclaimedIn(state));

/** @hime5 repositories.reception.moment */
type Moment = Readonly<{ open: readonly string[]; now: number }>;

export const unreadAccounts = (state: ReceptionState, { open, now }: Moment): readonly string[] =>
  pipe(
    open,
    Arr.filter(
      (name) =>
        !Option.exists(accountOf(state, name).usage, ({ readAt }) => now - readAt <= FRESH_LIMIT),
    ),
  );

export const opened =
  (name: string) =>
  (state: ReceptionState): ReceptionState =>
    withAccount(state, name, { restsUntil: NEVER });

export const measured =
  (name: string, usage: typeof Usage.Type) =>
  (state: ReceptionState): ReceptionState =>
    withAccount(state, name, { usage: Option.some(usage) });

export const noticed =
  (at: number) =>
  (state: ReceptionState): ReceptionState => {
    if (isUnclaimed(state)) {
      return state;
    }
    return { ...state, wake: Option.some({ ...UNFIRED, at, unanswered: NEVER }) };
  };

export const claimed =
  (name: string, at: number) =>
  (state: ReceptionState): Option.Option<ReceptionState> =>
    pipe(
      unclaimedIn(state),
      Option.map((wake) => ({
        ...withAccount(state, name, { firedAt: at, restsUntil: NEVER }),
        wake: Option.some({ ...wake, firedTo: Option.some(name), at }),
      })),
    );

/** @hime5 repositories.reception.release */
type Release = Readonly<{ restsUntil: number; unanswered: number }>;

export const released =
  (name: string, { restsUntil, unanswered }: Release) =>
  (state: ReceptionState): ReceptionState => {
    const resting = withAccount(state, name, { restsUntil });
    return pipe(
      state.wake,
      Option.filter(({ firedTo }) => Option.contains(firedTo, name)),
      Option.match({
        onNone: () => resting,
        onSome: (wake) => ({
          ...resting,
          wake: Option.some({ ...wake, ...UNFIRED, unanswered: wake.unanswered + unanswered }),
        }),
      }),
    );
  };

export const dropped = (state: ReceptionState): ReceptionState => ({
  ...state,
  wake: Option.none(),
});
