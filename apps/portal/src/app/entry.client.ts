import { hydrate } from "@masseater.dev/plover/client";
import { Effect } from "effect";

import { AppRoute } from "#/shared/routes/index.ts";

import { App } from "./app.ts";

Effect.runFork(hydrate({ app: App, routes: AppRoute }));
