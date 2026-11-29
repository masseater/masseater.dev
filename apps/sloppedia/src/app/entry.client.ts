import { Router } from "@effect/ui";
import { hydrateSite } from "@masseater.dev/effect-ui/site-client";
import { Effect, Option } from "effect";

import { preloadBody } from "#/entities/article/index.ts";
import { slugOf } from "#/pages/wiki/index.ts";
import { AppRoute } from "#/shared/config/index.ts";

import { App } from "./app.ts";

const props = Router.props(AppRoute).pipe(
  Effect.tap(({ route }) =>
    Option.match(slugOf(route), { onNone: () => Effect.void, onSome: preloadBody }),
  ),
);

Effect.runFork(hydrateSite({ app: App, routes: AppRoute, props }));
