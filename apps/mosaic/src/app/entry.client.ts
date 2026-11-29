import { Router } from "@effect/ui";
import { hydrateSite } from "@masseater.dev/effect-ui/site-client";

import { AppRoute } from "#/shared/config/index.ts";
import { runtime } from "#/shared/lib/telemetry.ts";

import { App } from "./app.ts";

runtime.runFork(hydrateSite({ app: App, routes: AppRoute, props: Router.props(AppRoute) }));
