---
name: start-plover-app
description: >
  Use when creating a new full-stack Effect UI app with @masseater.dev/plover, from an empty
  directory to a built Worker: package.json, vite.config.ts, index.html, the shared route, the first
  query and command, the *.server.ts file, the two entries, the first build and the Alchemy stack
  that deploys it. For what plover is and whether to use it, use discover-plover.
metadata:
  purpose: >
    Give an AI the exact files and order to create a working plover app and to check that it built,
    so a new app needs no copying from another app by guesswork.
  type: lifecycle
  library: "@masseater.dev/plover"
  library_version: "0.0.0"
requires:
  - discover-plover
sources:
  - "masseater/masseater.dev:libs/plover/src/app/**"
  - "masseater/masseater.dev:libs/plover/src/features/split-build/**"
  - "masseater/masseater.dev:apps/plover-todo/**"
---

# start-plover-app

Create the app in `apps/<name>` of the masseater.dev monorepo. `apps/plover-todo` is the smallest working app, so compare every file with its counterpart there.

The layers follow the monorepo's feature-sliced layout: `app`, `pages`, `entities` and `shared`. Declarations of a query or command go to `entities`, the screen to `pages`, and the route to `shared/config`.

## 1. package.json

```json
{
  "name": "<name>",
  "version": "0.0.0",
  "private": true,
  "type": "module",
  "imports": { "#/*": "./src/*" },
  "dependencies": {
    "@effect/ui": "catalog:",
    "@masseater.dev/plover": "workspace:*",
    "effect": "catalog:stack"
  },
  "devDependencies": {
    "@cloudflare/workers-types": "catalog:",
    "@types/node": "catalog:",
    "typescript": "catalog:stack",
    "vite-plus": "catalog:stack"
  }
}
```

The `name` becomes the `service.name` of every span and log the app sends.

Run `vp install` after you add the directory.

## 2. vite.config.ts and index.html

```ts no-check
import { plover } from "@masseater.dev/plover/vite";
import { defineConfig } from "vite-plus";

export default defineConfig({ plugins: [plover()] });
```

```html
<!doctype html>
<html>
  <head>
    <meta charset="utf-8" />
  </head>
  <body>
    <div id="app"><!--app-html--></div>
    <script type="module" src="/src/app/entry.client.ts"></script>
  </body>
</html>
```

`<!--app-html-->` is where the server puts the rendered page. The `#app` id is required, because `hydrate` looks for it.

`plover()` takes four options, all optional: `entry` for the Worker entry (default `/src/app/entry.server.ts`), `source` for the directory it scans (default `src`), `types` for the generated file (default `src/app/plover.gen.ts`) and `cloudflare` for the options of Alchemy's Cloudflare plugin.

## 3. The route

```ts no-check
import { Route } from "@effect/ui";

export const AppRoute = Route.union({ Home: Route.make("/"), NotFound: Route.make("/*") });
```

Put it where both entries can import it, such as `src/shared/config/routes.ts`. Both `serve` and `hydrate` take the same routes. The Vite `base` must be absolute, such as `/`, and it is the prefix of `_rpc` and `_otlp`.

## 4. The first query, command and page

Declare each one in its own module under `src/entities/<name>/model/`. [write-server-code](../write-server-code/SKILL.md) shows how, and `apps/plover-todo/src/entities/todo` and `apps/plover-todo/src/pages/todos` are the reference.

## 5. The server file

Create `src/app/<name>.server.ts` that implements each declaration with `toLayer`. Export each layer as a `const`. [write-server-code](../write-server-code/SKILL.md) has the rules.

## 6. The two entries

`src/app/entry.server.ts` exports the Worker. The export must be named `worker`.

```ts no-check
import { serve } from "@masseater.dev/plover/worker";

import { Page } from "#/pages/home/index.ts";
import { AppRoute } from "#/shared/config/index.ts";

export const worker = serve({ app: Page, routes: AppRoute, layer: Layer.empty });
```

`layer` provides the services that your server files require, such as a store. Use `Layer.empty` only while no server file requires anything.

`src/app/entry.client.ts` hydrates the page.

```ts no-check
import { hydrate } from "@masseater.dev/plover/client";
import { Effect } from "effect";

import { Page } from "#/pages/home/index.ts";
import { AppRoute } from "#/shared/config/index.ts";

Effect.runFork(hydrate({ app: Page, routes: AppRoute }));
```

## 7. Build and check

```sh
vp build
```

The build must produce these two results.

- `dist/ssr/index.js` is the Worker. `dist/client/` holds the browser assets and has no `index.html`, because the Worker keeps it as the page template.
- `src/app/plover.gen.ts` exists. Commit it.

Then run `vp check` so the generated types are checked. A type error in `serve` that names a missing service means a `*.server.ts` file requires something that `layer` does not provide.

If the build fails, [errors](../write-server-code/references/errors.md) lists each message and its fix.

To prove that the app works, add the end-to-end test from [test-plover-app](../test-plover-app/SKILL.md). Building is not proof.

## 8. Deploy

The Worker is deployed by an Alchemy stack in the app. Use one Vite website resource and trace it.

```ts no-check
import { Website, providers, state } from "@alchemy.run/cloudflare";
import { withWorkersTracing } from "@r_masseater/workers-tracing/alchemy";
import { Stack } from "alchemy";
import { Effect } from "effect";

const web = Website.Vite("Web");

export default Stack(
  "<name>",
  { providers: withWorkersTracing()(providers()), state: state() },
  Effect.gen(function* stack() {
    const { url } = yield* web;
    return { url };
  }),
);
```

Alchemy appends its own Cloudflare plugin to the plugins of `vite.config.ts` and runs the build. plover detects that and does not add a second copy. Do not add `@cloudflare/vite-plugin` to the app.

Without `withWorkersTracing`, the Worker's traces and logs are not kept. [trace-plover-app](../trace-plover-app/SKILL.md) covers the check after deploy.

Follow `cloudflare-caution` for domains, bindings and usage limits before you deploy.

## Running locally

> Not working yet: plover has no verified local dev server. `vp dev` on `apps/plover-todo` starts, but the Worker fails to load with `Failed to load url node:async_hooks`, because the plugin passes no `nodejs_compat` flag to the dev Worker. Until this is fixed, check changes with the build and the Miniflare test.

## Common mistakes

### HIGH: Exporting the Worker under another name

Wrong:

```ts no-check
export const app = serve({ app: Page, routes: AppRoute, layer: Layer.empty });
```

Correct:

```ts no-check
export const worker = serve({ app: Page, routes: AppRoute, layer: Layer.empty });
```

The generated Worker module re-exports `worker` as the default export of the Worker. Any other name leaves the Worker without a handler.

### HIGH: Leaving out `<!--app-html-->` or `id="app"` in index.html

The server cannot place the page, or `hydrate` fails with `NoSuchElementError` because it finds no `#app`.

### MEDIUM: Adding the official Cloudflare Vite plugin

Alchemy is not compatible with `@cloudflare/vite-plugin`. plover already adds the Alchemy plugin.

### MEDIUM: Not committing plover.gen.ts

The generated file carries the types of `serve`. Without it, a fresh checkout cannot type-check until the first build.
