import type { MoneyPortalRpc, SlidesRpc } from "@masseater.dev/portal-protocol";
import { runner } from "@r_masseater/workers-otel/workers-tracing/effect";
import { WorkerEntrypoint } from "cloudflare:workers";
import { Effect, Logger, Option } from "effect";

import { searchSlides } from "#/search-slides/index.ts";
import type { SlideBindings } from "#/search-slides/index.ts";

type PortalResult = Awaited<ReturnType<MoneyPortalRpc["read"]>>;

const runLogged = runner(Logger.layer([Logger.withLeveledConsole(Logger.formatStructured)]));

const searched = (
  bindings: SlideBindings,
  query: string,
  limit: number,
): Effect.Effect<PortalResult> =>
  searchSlides(bindings, { query, limit, deck: Option.none() }).pipe(
    Effect.matchEffect({
      onFailure: ({ message }) =>
        Effect.logWarning("sundries.slides.failed").pipe(
          Effect.annotateLogs({ message }),
          Effect.as<PortalResult>({ status: "failed", errorTag: "UpstreamFailed", text: message }),
        ),
      onSuccess: (slides) => Effect.succeed<PortalResult>({ status: "ok", body: slides }),
    }),
  );

export class Slides extends WorkerEntrypoint implements SlidesRpc {
  public search(query: string, limit: number): Promise<PortalResult> {
    return runLogged(
      searched(this.env, query, limit).pipe(Effect.annotateLogs({ entrypoint: this.ctx.props })),
    );
  }
}
