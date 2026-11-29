---
name: add-http-endpoints
description: >
  Use when a plover app must serve HTTP to something other than its own browser, such as a webhook,
  a public JSON API or an OAuth callback: effect/http-api definitions with schema validation and
  typed errors, implemented in a second Alchemy Worker of the same stack.
metadata:
  purpose: >
    Let an AI add a validated HTTP endpoint with the official Effect HTTP API, and keep the
    app's own screens on RPC.
  type: core
  library: "@masseater.dev/plover"
  library_version: "0.0.0"
requires:
  - declare-plover-stack
sources:
  - "masseater/masseater.dev:libs/plover/src/features/serve-worker/**"
---

# add-http-endpoints

plover's Worker serves the pages and the RPC route for the app's own screens. Anything else that speaks HTTP uses `effect/http-api`, the official schema-first API, in its own Worker of the same stack. A second source of truth for the app's own screens is a mistake, so a screen never calls these endpoints.

## Declare the API

The declaration is a plain value that the server and every typed client import.

```ts no-check
import { Schema } from "effect";
import { HttpApi, HttpApiEndpoint, HttpApiGroup } from "effect/http-api";

export class PaymentFailed extends Schema.TaggedErrorClass<PaymentFailed>()(
  "PaymentFailed",
  { reason: Schema.String },
  { httpApiStatus: 402 },
) {}

export class StripeGroup extends HttpApiGroup.make("stripe").add(
  HttpApiEndpoint.post("event", "/hooks/stripe", {
    payload: Schema.Struct({ type: Schema.String, id: Schema.String }),
    success: Schema.Void,
    error: PaymentFailed,
  }),
) {}

export class HooksApi extends HttpApi.make("hooks").add(StripeGroup) {}
```

`httpApiStatus` maps a typed error to a real status. A body that does not match `payload` is answered with a 400 and a structured error before the handler runs.

## Implement and serve it

`HttpApiBuilder.group` constructs a handler layer. The Worker returns the served API as its `fetch`, as the Alchemy Effect HTTP guide shows.

```ts no-check
const stripeLive = HttpApiBuilder.group(HooksApi, "stripe", (handlers) =>
  handlers.handle("event", ({ payload }) => RecordPayment.enqueue(payload)),
);
```

## Rules

- Answer a failure that the caller can act on with a typed error. A defect answers a 500 with no detail.
- Verify a webhook's signature before the handler trusts the payload.
- Keep the Worker's host or path explicit in the stack, and keep it behind Cloudflare Access when only the owner calls it.

## Common mistakes

### HIGH: Adding a fetch call or an endpoint for the app's own screens

The RPC route already carries every query and command with the same types.

### HIGH: Trusting a webhook body without checking its signature

A schema proves the shape, not the sender.
