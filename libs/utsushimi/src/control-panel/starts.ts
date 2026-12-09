import { Effect, Option } from "effect";
import type { HttpClient } from "effect/http";

import type { PanelParts, PanelView } from "#/control-panel/parts.ts";

import { Limits } from "./limits.ts";
import { Mic } from "./mic.ts";
import { Models } from "./models.ts";

const begin =
  (parts: PanelParts) =>
  (view: PanelView): Effect.Effect<void, never, HttpClient.HttpClient> =>
    Effect.gen(function* starting() {
      yield* Effect.forkDetach(Models.load(parts)(view.root));
      if (parts.query.mic) {
        yield* Effect.forkDetach(Mic.startOnGesture(parts)(view));
      }
      for (const direction of Option.toArray(parts.query.direction)) {
        Limits.press(view.root, direction);
      }
    });

/**
 * @hime5 utsushimi.starts.starts
 * @internal
 */
export const Starts = { begin };
