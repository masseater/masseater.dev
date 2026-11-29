---
name: test-plover-app
description: >
  Use when proving that a @masseater.dev/plover app or a change to plover works end to end: building
  the app, running the built Worker in Miniflare, driving it with Chrome through Playwright,
  checking that server code is absent from the browser bundle, and asserting the traces from both
  sides with tailWorker. Use it before you call any plover change done.
metadata:
  purpose: >
    Give an AI the one test shape that proves the split, the RPC call and the measurement of a
    plover app on the real Workers runtime, so a green build is never taken as proof.
  type: core
  library: "@masseater.dev/plover"
  library_version: "0.0.0"
requires:
  - start-plover-app
sources:
  - "masseater/masseater.dev:apps/plover-todo/src/app/todos.test.ts"
  - "masseater/masseater.dev:apps/plover-todo/src/app/todos.test.support.ts"
---

# test-plover-app

Read [start-plover-app](../start-plover-app/SKILL.md) first. A plover app is correct only when it works on the Workers runtime. Mocks of the Worker or of RPC do not prove that. Test the built output.

`apps/plover-todo/src/app/todos.test.ts` and `todos.test.support.ts` are the model. Copy their structure for another app and change the names.

## Dev dependencies

The app needs `miniflare`, `playwright-core`, `@r_masseater/vitest-otlp` and `@effect/platform-node`. Declare in the app's `vite.config.ts` why each is needed, as the sample does under `msch.devDependencies`.

In test mode the config adds the `otlp()` plugin of `@r_masseater/vitest-otlp` and leaves out `plover()`. The test builds the app itself with `plover()` from the app's own config.

## The steps of the test

1. **Build.** Call `createBuilder({ root, mode: "production" })` from `vite-plus` and then `buildApp()`. This writes `dist/client` and `dist/ssr/index.js`.
2. **Check the split.** Read every script in `dist/client/assets` and read `dist/ssr/index.js`. A string that only the server code holds, such as the key of a server-only service, must be in the Worker and absent from the browser scripts.
3. **Run the Worker.** Start Miniflare with `scriptPath` set to `dist/ssr/index.js`, `compatibilityFlags: ["nodejs_compat"]`, and `assets` set to `dist/client` with `routerConfig: { has_user_worker: true }`.
4. **Fetch a page and a missing path.** The page must contain the rendered HTML, and an unknown path must return 404.
5. **Drive the browser.** Launch Chrome through `playwright-core`, open the Miniflare URL, wait for `networkidle`, click a button that runs a command, and wait for the result. This proves hydration and the RPC call.
6. **Assert the traces.** Start Miniflare with a streaming tail from `tailWorker({ serviceName })` of `@r_masseater/vitest-otlp/workers`. Click, then close the page with `runBeforeUnload: true` so the browser flushes its telemetry. Wait for the spans and logs with `waitForSpans` and `waitForLogs`, then assert them as the list in [trace-plover-app](../trace-plover-app/SKILL.md) does.

Dispose each Miniflare and browser with `Effect.acquireRelease` so a failed test does not leave processes.

## Run it

```sh
vp test run
```

Run it from the app's directory. A single browser run takes tens of seconds, so set a long `testTimeout`, such as `120_000`.

The test passes only if all of these hold.

- Server-only strings are in the Worker and not in the browser scripts.
- The page renders on the Worker, and the click changes the page.
- The Worker and the browser spans of one click are linked by the trace ID.

Report which assertions ran. If Chrome or Miniflare cannot run in your environment, say that the end-to-end check is not verified. Do not replace it with a build.

## Common mistakes

### HIGH: Counting the build as the test

The build passes even when the Worker fails to load. The failure appears only when Miniflare starts it, as in a missing `nodejs_compat` flag.

### HIGH: Asserting only the response of the Worker

A page that renders on the Worker can still fail to hydrate. Drive a real browser and click.

### MEDIUM: Closing the page without `runBeforeUnload`

The browser SDK flushes spans when the page unloads. Closing it abruptly drops the last spans, and the assertion waits until its timeout.

### MEDIUM: Using the Worker's wall clock to match spans

Match parent and child spans by `spanId`, `parentSpanId` and `traceId`, as the sample test does.
