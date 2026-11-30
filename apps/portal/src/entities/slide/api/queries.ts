import { run } from "@r_masseater/masseater-utils/workers-tracing/effect";
import { createIsomorphicFn } from "@tanstack/react-start";
import { Effect } from "effect";

import { browserClient, createQueries, serverClient } from "#/shared/api/index.ts";

import type { SlidesRoutes } from "./slides-routes.server.ts";

const loadSlidesHandle = (): Promise<(request: Request) => Promise<Response>> =>
  run(
    Effect.promise(() => import("./handle.server.ts")).pipe(
      Effect.map((module) => module.handleSlides),
    ),
  );

const client = createIsomorphicFn()
  .server(() => serverClient<SlidesRoutes>(loadSlidesHandle))
  .client(() => browserClient<SlidesRoutes>());

export const slidesQueries = createQueries<SlidesRoutes>(client()).api.slides;
