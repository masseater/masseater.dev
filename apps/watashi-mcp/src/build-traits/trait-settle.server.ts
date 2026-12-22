import type { failedAt } from "@masseater.dev/mcp-tool-call";
import { Array as Arr, Effect, Record as Rec, pipe } from "effect";

import { encodeJson } from "#/db/index.server.ts";
import type { Embedder, VectorTexts } from "#/trait/index.server.ts";
import { embedTexts } from "#/trait/index.server.ts";
import { planTraits, isActive, keyText, supportsOf } from "#/trait/index.ts";
import type { Plan, Step } from "#/trait/index.ts";

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

/** @hime5 watashi-mcp.build-traits.trait-settle.settled */
export type Settled = Readonly<{ plan: Plan; vectors: VectorTexts }>;

const quotesOf = (trait: Plan["touched"][number]): string =>
  pipe(
    supportsOf(trait),
    Arr.map((item) => item.quote),
    Arr.join("\n"),
  );

const vectorsOf = (plan: Plan): Effect.Effect<VectorTexts, UpstreamFailed, Embedder> => {
  const active = pipe(plan.touched, Arr.filter(isActive));
  return embedTexts(pipe(active, Arr.map(quotesOf))).pipe(
    Effect.flatMap((items) => Effect.forEach(items, encodeJson, { concurrency: 1 })),
    Effect.map((texts) =>
      Rec.fromEntries(
        Arr.zipWith(active, texts, (trait, text) => [keyText(trait.key), text] as const),
      ),
    ),
  );
};

export const settle = (step: Step): Effect.Effect<Settled, UpstreamFailed, Embedder> => {
  const plan = planTraits(step);
  return vectorsOf(plan).pipe(Effect.map((vectors) => ({ plan, vectors })));
};
