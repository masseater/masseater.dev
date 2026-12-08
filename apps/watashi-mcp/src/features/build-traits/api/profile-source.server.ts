import { desc, eq } from "drizzle-orm";
import { Array as Arr, Effect, Option, Order, String as Str, pipe } from "effect";

import type { TraitInput } from "#/features/build-traits/model/profile-outline.ts";
import type { Database } from "#/shared/db/index.server.ts";
import { query } from "#/shared/db/index.server.ts";
import { memory, NOT_RETRACTED } from "#/shared/db/index.ts";
import type { StorageFailed } from "#/shared/db/index.ts";
import { scanAll } from "#/shared/life-record/index.server.ts";
import { SELF, factStateOf, itemOf, todayJst } from "#/shared/life-record/index.ts";
import type { Body, Entry } from "#/shared/life-record/index.ts";
import { loadTraits } from "#/shared/trait/index.server.ts";
import { GLOBAL, idOf, isActive, supportsOf } from "#/shared/trait/index.ts";
import type { TraitState } from "#/shared/trait/index.ts";

/** @hime5 watashi-mcp.build-traits.profile-source.server.recent-memos */
const RECENT_MEMOS = 40;

/** @hime5 watashi-mcp.build-traits.profile-source.server.day-start */
const DAY_START = 0;

/** @hime5 watashi-mcp.build-traits.profile-source.server.day-end */
const DAY_END = 10;

const dayOf = Str.slice(DAY_START, DAY_END);

/** @hime5 watashi-mcp.build-traits.profile-source.server.never-seen */
const NEVER_SEEN = "";

const lastSeenOf = (trait: TraitState): string =>
  pipe(
    trait.evidence,
    Arr.map((item) => dayOf(item.observedAt)),
    Arr.match({ onEmpty: () => NEVER_SEEN, onNonEmpty: Arr.max(Order.String) }),
  );

const traitInput = (trait: TraitState): Option.Option<TraitInput> => {
  const supports = supportsOf(trait).length;
  return Option.map(idOf(trait), (ref) => ({
    ref,
    kind: trait.kind,
    limited: trait.scope !== GLOBAL,
    statement: trait.statement,
    supports,
    contradicts: trait.evidence.length - supports,
    lastSeen: lastSeenOf(trait),
  }));
};

const isOwnerFact =
  (today: string) =>
  (entry: Entry): boolean =>
    entry.row.about === SELF && factStateOf(today)(entry) !== "ended";

const ownerFacts = (today: string): Effect.Effect<readonly Body[], StorageFailed, Database> =>
  scanAll(["profile_fact"]).pipe(
    Effect.map((entries) => pipe(entries, Arr.filter(isOwnerFact(today)), Arr.map(itemOf(today)))),
  );

/** @hime5 watashi-mcp.build-traits.profile-source.server.recent-memos-query */
const recentMemos: Effect.Effect<readonly Body[], StorageFailed, Database> = query((db) =>
  db
    .select({
      name: memory.name,
      description: memory.description,
      updatedAt: memory.updatedAt,
    })
    .from(memory)
    .where(eq(memory.retractedAt, NOT_RETRACTED))
    .orderBy(desc(memory.updatedAt))
    .limit(RECENT_MEMOS),
).pipe(Effect.map(Arr.map((row) => ({ ...row, updatedAt: dayOf(row.updatedAt) }))));

export type ProfileSource = Readonly<{
  ownerFacts: readonly Body[];
  recentMemos: readonly Body[];
  traits: readonly TraitInput[];
}>;

/** @hime5 watashi-mcp.build-traits.profile-source.server.profile-source */
export const profileSource: Effect.Effect<ProfileSource, StorageFailed, Database> = Effect.gen(
  function* profileSourceOf() {
    const today = yield* todayJst;
    const traits = yield* loadTraits;
    return {
      ownerFacts: yield* ownerFacts(today),
      recentMemos: yield* recentMemos,
      traits: pipe(traits, Arr.filter(isActive), Arr.map(traitInput), Arr.getSomes),
    };
  },
);
