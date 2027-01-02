import { Effect } from "effect";

import type { PortalFailed, Upstreams } from "#/api/index.server.ts";
import { jsonBody, personal, rpcBody } from "#/api/index.server.ts";

import { LifePage } from "./life-item.ts";
import { PersonalTimeline, mergeTimeline } from "./timeline.ts";
import type { TimelineEntry } from "./timeline.ts";

/** @hime5 portal.watashi-reads.server.life-events */
const LIFE_EVENTS = { record: "life_event", order: "time", limit: 1000 } as const;

/** @hime5 portal.watashi-reads.server.timeline */
export const timeline: Effect.Effect<readonly TimelineEntry[], PortalFailed, Upstreams> =
  Effect.all(
    {
      events: jsonBody({ schema: PersonalTimeline, call: personal("/timeline.json") }),
      life: rpcBody({ schema: LifePage, call: ({ WATASHI }) => WATASHI.lifeRead(LIFE_EVENTS) }),
    },
    { concurrency: "unbounded" },
  ).pipe(Effect.map(({ events, life }) => mergeTimeline({ personal: events, life: life.items })));
