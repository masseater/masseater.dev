import type { failedAt } from "@masseater.dev/mcp-tool-call";
import { Array as Arr, Clock, Effect, Option, String as Str, pipe } from "effect";

import type { Database } from "#/db/index.server.ts";
import { nowIso } from "#/db/index.server.ts";
import type { StorageFailed } from "#/db/index.ts";
import { saveTraitJa, loadTraitJa, loadTraits } from "#/trait/index.server.ts";
import { idOf, isActive, japaneseOf, TraitTranslator } from "#/trait/index.ts";
import type { JaRows, TraitState } from "#/trait/index.ts";

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

/** @hime5 watashi-mcp.build-traits.trait-translate.pending */
type Pending = Readonly<{ id: number; trait: TraitState }>;

/** @hime5 watashi-mcp.build-traits.trait-translate.translate-failure */
export type TranslateFailure = StorageFailed | UpstreamFailed;

/** @hime5 watashi-mcp.trait-translate.server.none-yet */
const NONE_YET = 0;

/** @hime5 watashi-mcp.trait-translate.server.one-more */
const ONE_MORE = 1;

const translated = (text: string): Effect.Effect<string, UpstreamFailed, TraitTranslator> =>
  Effect.gen(function* translateText() {
    if (Str.isEmpty(text)) {
      return text;
    }
    const translator = yield* TraitTranslator;
    return yield* translator.toJapanese(text);
  });

const translateOne = ({
  id,
  trait,
}: Pending): Effect.Effect<void, TranslateFailure, TraitTranslator | Database> =>
  Effect.gen(function* translateTrait() {
    const statement = yield* translated(trait.statement);
    const why = yield* translated(trait.why);
    const updatedAt = yield* nowIso;
    yield* saveTraitJa({
      traitId: id,
      sourceStatement: trait.statement,
      sourceWhy: trait.why,
      statement,
      why,
      updatedAt,
    });
  });

const pendingOf = (traits: readonly TraitState[], rows: JaRows): readonly Pending[] =>
  pipe(
    traits,
    Arr.filter(isActive),
    Arr.filter((trait) => Option.isNone(japaneseOf(rows)(trait))),
    Arr.flatMap((trait) =>
      idOf(trait).pipe(
        Option.map((id): Pending => ({ id, trait })),
        Option.toArray,
      ),
    ),
  );

const translateFrom = (
  pending: readonly Pending[],
  deadline: number,
  done: number,
): Effect.Effect<number, TranslateFailure, TraitTranslator | Database> =>
  Effect.gen(function* nextTrait() {
    const now = yield* Clock.currentTimeMillis;
    const next = Arr.get(pending, done);
    if (Option.isNone(next) || now >= deadline) {
      return done;
    }
    yield* translateOne(next.value);
    return yield* translateFrom(pending, deadline, done + ONE_MORE);
  });

export const translateTraits = (
  deadline: number,
): Effect.Effect<number, TranslateFailure, TraitTranslator | Database> =>
  Effect.gen(function* translateAll() {
    const traits = yield* loadTraits;
    const rows = yield* loadTraitJa;
    return yield* translateFrom(pendingOf(traits, rows), deadline, NONE_YET);
  }).pipe(Effect.withSpan("watashi.traits.translate"));
