import { QueryClient } from "@tanstack/react-query";
import { createRouter, stringifySearchWith } from "@tanstack/react-router";
import { Record } from "effect";

import { routeTree } from "./route-tree.ts";

export type PublicRouter = ReturnType<typeof createRouter<typeof routeTree>>;

const routerOf = (queryClient: QueryClient): PublicRouter =>
  createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    defaultPreload: "intent",
    defaultPreloadStaleTime: 0,
    parseSearch: (searchStr) => Record.fromEntries(new URLSearchParams(searchStr)),
    stringifySearch: stringifySearchWith(JSON.stringify),
  });

declare module "@tanstack/react-router" {
  interface Register {
    router: PublicRouter;
  }
}

export const createPublicRouter = (): Readonly<{
  router: PublicRouter;
  queryClient: QueryClient;
}> => {
  const queryClient = new QueryClient();
  return { router: routerOf(queryClient), queryClient };
};
