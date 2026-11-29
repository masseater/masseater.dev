---
name: discover-plover
description: >
  Use when someone asks what plover is, what it does for them, why it exists, how it differs from
  TanStack Start or from Effect UI alone, or whether a new app should be built with it, and when you
  must explain plover to a person who has never heard of it. Read this before choosing plover. To
  start building, use start-plover-app.
metadata:
  purpose: >
    Let an AI with no context explain to a person what plover does for them, which problems it
    removes, where it stops, and when it is the right choice.
  type: lifecycle
  library: "@masseater.dev/plover"
  library_version: "0.0.0"
sources:
  - "masseater/masseater.dev:libs/plover/src/**"
  - "masseater/masseater.dev:apps/plover-todo/src/**"
---

# discover-plover

plover is a full-stack framework for Effect UI apps that run on Cloudflare Workers.
You write pages, queries and commands in TypeScript with Effect.
plover builds the browser bundle, the Worker, the calls between them and the telemetry of both.

The shortest description is Rails for Effect.
It is not Rails-level magic. Types and files do not connect themselves across the whole app.
It does the part of Rails that matters most here: it takes care of what you would otherwise have to remember to add.

## What it does for you

A full-stack Effect UI app on Workers needs a lot of plumbing. plover writes or enforces each piece.

- **Server code stays on the server.** You put the implementation of a query or command in a file named `*.server.ts`. The browser build never contains such a file. Importing one from browser code fails the build with a message that names the file.
- **The browser calls the server with types.** A query or command is declared once, with its schemas, in a module that both sides import. The browser calls it like any other Effect UI query. The arguments, the result and the typed errors keep their types across the network.
- **No endpoints to write.** plover exposes every implemented query and command over Effect RPC at `<base>_rpc` and builds the browser client for it. There is no route, no fetch call and no serializer in your code.
- **The wiring is generated and checked.** The Vite plugin scans `*.server.ts` and writes `src/app/plover.gen.ts`. The type of `serve` then requires your `layer` to provide whatever the server implementations need, so a missing service is a type error, not a runtime failure.
- **Cloudflare is already set up.** `plover()` adds Alchemy's Cloudflare Vite plugin. You write no `wrangler` file and no Worker entry. `serve` returns the `fetch` handler of the Worker.
- **Pages render on the server and hydrate in the browser.** The Worker renders each page with Effect UI and hands its state to the browser, which hydrates it.
- **Failures do not leak.** An unexpected failure in a server implementation is logged on the Worker, and the browser only sees `Internal server error`. A typed failure that you declared reaches the browser as the same typed value.
- **Everything is measured with no code.** The Worker and the browser record OpenTelemetry traces and logs by themselves. The browser's click and the Worker's work for it share one trace. See [trace-plover-app](../trace-plover-app/SKILL.md).
- **The dev loop follows your files.** Adding, changing or removing a `*.server.ts` file regenerates the registry and reloads the page.

## Why it exists

Effect UI describes a screen, its queries and its commands, but it has no server half for Workers. Its own HTML server plugin runs the server in Node, so it cannot serve a Worker.

A query or command in Effect UI declares only a key and schemas. That is exactly what an Effect RPC call needs, so the two map one to one. plover is the layer that joins them.

Without plover, each app would hand-write the same pieces: the RPC group, the server handlers, the browser client, the Vite split between the two bundles, the Worker entry and the telemetry. Those pieces total about 1,600 lines in plover, and a mistake in any of them fails at run time.

The owner's top priority is measurement. A framework is the one place where tracing can be automatic for every app. An app that records no spans is a regression in plover.

## The philosophy you ride

Anything can be built now, so a framework is not valuable for the code it saves. It is valuable because you can ride its author's philosophy and stop weighing small decisions. plover is deliberately opinionated, and the owner is its only user and maintainer, so it takes sides instead of offering options.

These decisions are already made.

- Server code lives in a `*.server.ts` file beside the feature that uses it. There is no other place.
- Every call between browser and Worker is one Effect RPC route at `<base>_rpc`. There are no hand-written endpoints.
- Measurement is always on. There is no switch to turn tracing off.
- The runtime is Cloudflare Workers, the UI is Effect UI, the build is Vite, and the deploy is Alchemy.
- A typed failure that you declare is shown to the browser. Anything else is hidden.
- The plugin has four options. An app that needs more is a sign that plover should decide, not the app.

When an app needs something that plover should decide, add the decision to plover as an opinion and abstract it as far as it goes. Do not add a per-app setting. Because there is one user, a change may break the API, and every app moves to the new version together.

## Where it stops

plover does not provide any of these. Choose another tool or write it yourself.

- A database, migrations, authentication, background jobs and email. Server code reads Cloudflare bindings from `env` in `cloudflare:workers`.
- Anything outside Cloudflare Workers. Workers support is mandatory and built in. Other runtimes are not supported.
- Infinite queries. They have no RPC form yet, and the app fails at start with `UnsupportedService`.
- Scaffolding commands. Start an app from [start-plover-app](../start-plover-app/SKILL.md).
- React. The UI layer is Effect UI.

## When to choose it

Choose plover when all of these hold.

- The UI is written with Effect UI, or you want it to be.
- The app runs on Cloudflare Workers.
- You want server code beside the components that use it, with types across the network.
- You want traces of the browser and the Worker without writing tracing code.

Choose something else when the app needs React, a runtime other than Workers, or an infinite query.

TanStack Start with `createServerFn` has the same idea for React: server functions beside components, deployed to Workers. plover is the same idea for Effect UI, with Effect services instead of server functions and with measurement built in.

## Status

- The API is marked experimental and can change in any version. The owner is the only user and updates every app together with each change.
- The package is private to the masseater.dev monorepo. It is not on npm.
- `apps/plover-todo` is the sample app. Its test builds the app, runs the Worker in Miniflare, drives it with Chrome and checks the traces.
- `@effect/ui` is pinned to a preview build, and Alchemy is a beta. Check both before relying on a detail.

## Explain it to a person

Use plain words. A person who asks what plover is usually wants to know what they stop doing.

1. Say what it is: a framework that lets you build a web app in Effect where the screen, the server logic and the measurement live in one project and deploy to Cloudflare.
2. Say what you stop doing: writing API endpoints, writing the fetch calls and their types, setting up the Worker, and adding tracing.
3. Say how: you put server logic in a file whose name ends in `.server.ts`, and plover keeps it off the browser and lets the screen call it as if it were a local function.
4. Say what you get for free: pages that render on the server, calls that are typed from end to end, and a trace for every click that reaches into the server.
5. Say the limits: Cloudflare only, no database or login included, and the API still changes.

Then give the smallest real example from [how plover works](references/how-it-works.md), and offer to start with [start-plover-app](../start-plover-app/SKILL.md).

## Questions people ask

- **Is it like Next.js or Rails?** It is closest to Rails in spirit and to TanStack Start in shape. It has conventions that remove decisions, and it has no scaffold or ORM.
- **Do I need to know Effect?** Yes. The screens, services and layers are all Effect.
- **Can I use it without Cloudflare?** No.
- **Where do my secrets and databases go?** In Cloudflare bindings, read from `env` inside a `*.server.ts` file.
- **What does the browser download?** The shared declarations and the generated RPC client. Server implementations and their dependencies are not in the bundle. The sample app's test checks this.
- **How do I know it works?** `apps/plover-todo/src/app/todos.test.ts` proves the split, the RPC call and the traces from both sides.

## Next

- [How plover works](references/how-it-works.md) shows the parts and the path of one call. Read it when you must explain the design or change the framework.
- [start-plover-app](../start-plover-app/SKILL.md) builds a new app.
- [write-server-code](../write-server-code/SKILL.md) defines and implements queries and commands.
- [trace-plover-app](../trace-plover-app/SKILL.md) reads and deploys the telemetry.
- [test-plover-app](../test-plover-app/SKILL.md) tests an app end to end.
