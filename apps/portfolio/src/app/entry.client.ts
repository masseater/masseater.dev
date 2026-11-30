import { Router } from "@effect/ui";
import { hydrateSite } from "@masseater.dev/effect-ui/site-client";
import { Effect } from "effect";

import { preloadBody } from "#/entities/entry/index.ts";
import { AppRoute } from "#/shared/config/index.ts";

import { App } from "./app.ts";
import { resolve } from "./resolve.ts";
import type { Resolved } from "./resolve.ts";

const preload = (resolved: Resolved): Effect.Effect<void> => {
  if (resolved.kind === "entry") {
    return preloadBody(resolved.entry);
  }
  return Effect.void;
};

const props = Router.props(AppRoute).pipe(Effect.tap(({ route }) => preload(resolve(route))));

Effect.runFork(hydrateSite({ app: App, routes: AppRoute, props }));
