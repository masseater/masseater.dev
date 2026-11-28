import { createTextSearchRouter } from "@masseater.dev/start-shell/query-router";

import { routeTree } from "./route-tree.ts";

export type PublicRouter = ReturnType<typeof createTextSearchRouter<typeof routeTree>>;

declare module "@tanstack/react-router" {
  interface Register {
    router: PublicRouter;
  }
}

export const createPublicRouter = (): PublicRouter => createTextSearchRouter(routeTree);
