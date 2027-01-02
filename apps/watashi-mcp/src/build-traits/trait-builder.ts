import { createModels } from "@earendil-works/pi-ai/models";
import { Harness } from "@earendil-works/pi-durable";
import { PiHarness } from "agents/harness/pi";
import { Lifecycle } from "agents/lifecycle";
import { createAI } from "agents/models/pi-ai";
import { DurableObject } from "cloudflare:workers";
import type { env as workerEnv } from "cloudflare:workers";
import { Effect, Option, Semaphore } from "effect";

import { TRAIT_MODEL, traitRegistry } from "./trait-pi.ts";
import { buildTraits } from "./trait-run.server.ts";
import type { Conversation, RunSummary } from "./trait-run.server.ts";
import { ownerOf, traitRunner } from "./trait-services.server.ts";

/** @hime5 watashi-mcp.trait-builder.max-turns */
const MAX_TURNS = 3;

/** @hime5 watashi-mcp.trait-builder.one-run */
const ONE_RUN = 1;

/** @hime5 watashi-mcp.trait-builder.busy */
const BUSY = "busy";

/** @hime5 watashi-mcp.trait-builder.run-result */
export type RunResult = RunSummary | typeof BUSY;

const busy = (): RunResult => BUSY;

const logRun = (summary: RunResult): Effect.Effect<void> =>
  Effect.logInfo("watashi.traits.run").pipe(Effect.annotateLogs({ summary }));

export class TraitBuilder extends DurableObject {
  private readonly ai = createAI({
    binding: this.env.AI,
    metadata: { caller: "watashi-mcp.trait-builder" },
  });

  private readonly registry = traitRegistry();

  private readonly model = this.ai(TRAIT_MODEL);

  private readonly harness = new PiHarness({
    harness: ({ storage, context, onWake }): Promise<Harness> => {
      const models = createModels();
      models.setProvider(this.ai.provider);
      return Harness.open(storage, { models, registry: this.registry, onWake }, context);
    },
    defaults: { model: this.model, thinkingLevel: "low", maxTurns: MAX_TURNS },
  });

  private readonly gate = Semaphore.makeUnsafe(ONE_RUN);

  public readonly lifecycle = Lifecycle.install(this).use(this.harness);

  public run(): Promise<RunResult> {
    const session = this.harness.session();
    const conversation: Conversation = {
      pickModel: () => session.setModel(this.model),
      reset: () => session.reset(),
      prompt: (input) => session.prompt(input),
    };
    const guarded = buildTraits({ conversation, translator: this.env.AI, ai: this.env.AI }).pipe(
      this.gate.withPermitsIfAvailable(ONE_RUN),
      Effect.map(Option.getOrElse(busy)),
      Effect.tap(logRun),
    );
    return traitRunner(this.env)(guarded);
  }
}

/** @hime5 watashi-mcp.trait-builder.worker */
const worker: ExportedHandler<typeof workerEnv> = {
  scheduled: (_controller, bindings) => {
    const builder = ownerOf(bindings.TRAIT_BUILDER);
    const built = Effect.promise((): PromiseLike<RunResult> => builder.run());
    return traitRunner(bindings)(built.pipe(Effect.asVoid));
  },
};

export default worker;
