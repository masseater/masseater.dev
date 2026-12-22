import type { failedAt } from "@masseater.dev/mcp-tool-call";
import { Array as Arr, Effect, Option, Record as Rec, pipe } from "effect";

import type { Database } from "#/db/index.server.ts";
import type { StorageFailed } from "#/db/index.ts";
import type { Embedder } from "#/trait/index.server.ts";
import { embedTexts, loadTraitVectors, loadTraits } from "#/trait/index.server.ts";
import type { AnalystFailed, BatchSource, Candidates, Checked, TraitState } from "#/trait/index.ts";
import {
  TraitAnalyst,
  checkObservations,
  knownTraits,
  candidatesOf,
  unionOf,
} from "#/trait/index.ts";

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

/** @hime5 watashi-mcp.build-traits.trait-ask.asked */
export type Asked = Readonly<{ traits: readonly TraitState[]; checked: Checked }>;

/** @hime5 watashi-mcp.build-traits.trait-ask.present */
type Present = Arr.NonEmptyReadonlyArray<BatchSource>;

/** @hime5 watashi-mcp.trait-ask.server.nothing-checked */
const NOTHING_CHECKED: Checked = { accepted: [], rejected: 0 };

const presentOf = (batch: readonly BatchSource[]): readonly BatchSource[] =>
  pipe(
    batch,
    Arr.filter((item) => item.present),
  );

const candidatesFor = (
  traits: readonly TraitState[],
  present: Present,
): Effect.Effect<Candidates, StorageFailed | UpstreamFailed, Database | Embedder> =>
  Effect.gen(function* findCandidates() {
    const vectors = yield* loadTraitVectors;
    const embedded = yield* embedTexts(
      pipe(
        present,
        Arr.map((item) => item.source.text),
      ),
    );
    const sources = Arr.zipWith(present, embedded, (item, vector) => ({
      ref: item.source.ref,
      vector,
    }));
    return candidatesOf({ traits, vectors, sources });
  });

const askAnalyst = (
  traits: readonly TraitState[],
  batch: readonly BatchSource[],
  present: Present,
): Effect.Effect<
  Checked,
  AnalystFailed | StorageFailed | UpstreamFailed,
  TraitAnalyst | Database | Embedder
> =>
  Effect.gen(function* askTraitAnalyst() {
    const candidates = yield* candidatesFor(traits, present);
    const analyst = yield* TraitAnalyst;
    const result = yield* analyst.analyze({
      sources: pipe(
        present,
        Arr.map(({ source }) => ({
          ref: source.ref,
          text: source.text,
          candidates: pipe(
            Rec.get(candidates, source.ref),
            Option.getOrElse((): readonly string[] => []),
          ),
        })),
      ),
      traits: knownTraits({ traits, wanted: unionOf(candidates) }),
    });
    return checkObservations({ traits, batch, observations: result.observations, candidates });
  });

export const askAbout = (
  batch: readonly BatchSource[],
): Effect.Effect<
  Asked,
  AnalystFailed | StorageFailed | UpstreamFailed,
  TraitAnalyst | Database | Embedder
> =>
  Effect.gen(function* askAboutBatch() {
    const traits = yield* loadTraits;
    const checked = yield* Arr.match(presentOf(batch), {
      onEmpty: () => Effect.succeed(NOTHING_CHECKED),
      onNonEmpty: (present) => askAnalyst(traits, batch, present),
    });
    return { traits, checked };
  });
