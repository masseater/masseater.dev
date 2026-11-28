import { createQueryRouter } from "@masseater.dev/start-shell/query-router";

import { routeTree } from "./routeTree.gen.ts";

export type StartRouter = ReturnType<typeof createQueryRouter<typeof routeTree>>;

export const getRouter = (): StartRouter => createQueryRouter(routeTree);
