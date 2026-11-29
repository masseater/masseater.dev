import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "@tanstack/react-router";
import { Array as Arr, Option, pipe } from "effect";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import "#/app/styles.css";
import { PUBLIC_APP } from "#/shared/config/index.ts";

import { createPublicRouter } from "./router.ts";
import type { PublicRouter } from "./router.ts";

globalThis.addEventListener("vite:preloadError", () => {
  globalThis.location.reload();
});

const titleOf = (router: PublicRouter): Option.Option<string> =>
  pipe(
    router.state.matches,
    Arr.flatMap((match) => Option.toArray(Option.fromNullishOr(match.meta))),
    Arr.flatten,
    Arr.flatMap((meta) => Option.toArray(Option.fromNullishOr(meta))),
    Arr.flatMap((meta) => Option.toArray(Option.fromNullishOr(meta.title))),
    Arr.last,
  );

const { router, queryClient } = createPublicRouter();

router.subscribe("onRendered", () => {
  Option.map(titleOf(router), (title) => {
    document.title = title;
  });
});

Option.map(Option.fromNullishOr(document.querySelector(`#${PUBLIC_APP.rootId}`)), (element) => {
  createRoot(element).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  );
});
