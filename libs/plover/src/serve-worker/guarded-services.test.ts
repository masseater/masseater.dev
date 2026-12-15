import { Effect, Layer, Option, Schema } from "effect";
import { HttpRouter } from "effect/http";
import { expect, test } from "vite-plus/test";

import { Access, guarded } from "#/access.ts";
import { Catalog, Greeter, Probe, implementations } from "#/doubles/index.ts";

import { servedLayer } from "./guarded-services.ts";
import { principalLayer } from "./principal-layer.ts";
import { restLayer } from "./rest-layer.ts";

/** @hime5 plover.guarded-services.test.unauthorized */
const UNAUTHORIZED = 401;

/** @hime5 plover.guarded-services.test.ok */
const OK = 200;

/** @hime5 plover.guarded-services.test.app */
const app = Layer.mergeAll(restLayer, principalLayer).pipe(
  Layer.provide(servedLayer),
  Layer.provide(implementations),
  Layer.provide(Layer.succeed(Greeter)({ name: "test" })),
);

/** @hime5 plover.guarded-services.test.problem */
const Problem = Schema.fromJsonString(
  Schema.Struct({ status: Schema.Finite, title: Schema.String, instance: Schema.String }),
);

const answer = (host: string, key: string, args: string): Effect.Effect<Response> =>
  Effect.acquireUseRelease(
    Effect.sync(() => HttpRouter.toWebHandler(app, { disableLogger: true })),
    ({ handler }) =>
      Effect.promise(() =>
        handler(
          new Request(`http://${host}/_api/${key}?${new URLSearchParams({ args })}`, {
            headers: { host },
          }),
        ),
      ),
    ({ dispose }) => Effect.promise(dispose),
  );

const problemOf = (response: Response): Effect.Effect<Option.Option<typeof Problem.Type>> =>
  Effect.promise(() => response.text()).pipe(Effect.map(Schema.decodeOption(Problem)));

test("an owner-only service asks a visitor to sign in with a 401 problem, and a public one answers anyone", () =>
  Effect.gen(function* access() {
    guarded(() => Probe)(Probe.key, { access: Access.owner });
    guarded(() => Catalog)(Catalog.key, { access: Access.public });

    const visitor = yield* answer("app.example", Probe.key, '{"mode":"ok"}');
    const problem = yield* problemOf(visitor);
    const owner = yield* answer("localhost", Probe.key, '{"mode":"ok"}');
    const open = yield* answer("app.example", Catalog.key, '{"shelf":"a"}');

    expect({
      visitor: visitor.status,
      type: visitor.headers.get("content-type"),
      owner: owner.status,
      open: open.status,
    }).toStrictEqual({
      visitor: UNAUTHORIZED,
      type: "application/problem+json",
      owner: OK,
      open: OK,
    });
    expect(problem).toStrictEqual(
      Option.some({ status: UNAUTHORIZED, title: "Unauthorized", instance: `/_api/${Probe.key}` }),
    );
  }).pipe(Effect.runPromise));
