import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { WorkerEntrypoint } from "cloudflare:workers";
import { Logger } from "effect";

import { joinTailnet } from "#/join-tailnet/index.ts";
import type { JoinedTailnet, TailnetEnv } from "#/join-tailnet/index.ts";

/** @hime5 repositories.tailnet.tailnet-rpc */
export interface TailnetRpc extends Rpc.WorkerEntrypointBranded {
  join: (publicKey: unknown) => Promise<JoinedTailnet>;
}

/** @hime5 repositories.tailnet.logger */
const logger = Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]);

export class Tailnet extends WorkerEntrypoint<TailnetEnv> implements TailnetRpc {
  public join(publicKey: unknown): Promise<JoinedTailnet> {
    return runner(logger)(joinTailnet(publicKey)(this.env));
  }
}
