import { Router } from "@effect/ui";
import type { Route } from "@effect/ui";
import { BrowserRouter } from "@effect/ui/html";
import { Boolean as Bool, Effect, Layer } from "effect";

const pathOf = (url: string): string => new URL(url, globalThis.location.href).pathname;

const onThisPage = (url: string): boolean => pathOf(url) === globalThis.location.pathname;

const here = (): Readonly<{ url: string; state: unknown }> => ({
  url: `${globalThis.location.pathname}${globalThis.location.search}${globalThis.location.hash}`,
  state: globalThis.history.state,
});

const documentHistory = (): Router.History => ({
  current: here,
  push: (url, state) => {
    if (onThisPage(url)) {
      globalThis.history.pushState(state, "", url);
      return;
    }
    globalThis.location.assign(url);
  },
  replace: (url, state) => {
    if (onThisPage(url)) {
      globalThis.history.replaceState(state, "", url);
      return;
    }
    globalThis.location.replace(url);
  },
  go: (delta) => {
    globalThis.history.go(delta);
  },
  load: (href) => {
    globalThis.location.assign(href);
  },
  listen: (popped) => {
    const listener = (): void => {
      const { url, state } = here();
      popped(url, state);
    };
    globalThis.addEventListener("popstate", listener);
    return () => {
      globalThis.removeEventListener("popstate", listener);
    };
  },
});

const based = (routes: Route.AnyUnion, base: string): Layer.Layer<never> =>
  Layer.effectDiscard(
    Effect.acquireRelease(
      Effect.sync(() => {
        const previous = routes.base();
        routes.setBase(base);
        return previous;
      }),
      (previous) =>
        Effect.sync(() => {
          routes.setBase(previous);
        }),
    ),
  );

const documentRouter = (routes: Route.AnyUnion, base: string): Layer.Layer<Router.Services> =>
  Router.make({ routes, history: documentHistory() }).pipe(Layer.provide(based(routes, base)));

/**
 * The browser Router of an app. A published app's pages are files rendered ahead of time, so a
 * link loads the next page's document, which already holds its data: reading the site never asks
 * the Worker for anything, and the browser's back and forward cache and prerendering apply. Any
 * other app routes in the page with the browser Router.
 *
 * @internal
 */
export const routerOf = (
  routes: Route.AnyUnion,
  base: string,
  published: boolean,
): Layer.Layer<Router.Services> =>
  Bool.match(published, {
    onTrue: () => documentRouter(routes, base),
    onFalse: () => BrowserRouter.layer({ routes, base }),
  });
