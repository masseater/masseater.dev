import { subscribe } from "node:diagnostics_channel";
import type { ChannelListener } from "node:diagnostics_channel";

import { Array as Arr, Effect, Option, Predicate, Schema, pipe } from "effect";

/** @hime5 monkey-test.permission-audit.marker */
export const AUDIT_MARKER = "monkey-permission-audit ";

/** @hime5 monkey-test.permission-audit.scopes */
const SCOPES: readonly string[] = ["fs", "net", "child"];

/** @hime5 monkey-test.permission-audit.access */
export const AccessSchema = Schema.Struct({ permission: Schema.String, resource: Schema.String });

export type Access = typeof AccessSchema.Type;

const encodeAccess = Schema.encodeEffect(Schema.fromJsonString(AccessSchema));

const fieldOf = (message: unknown, name: string): string =>
  pipe(
    Option.liftPredicate(message, Predicate.hasProperty(name)),
    Option.map((found) => String(found[name])),
    Option.getOrElse(() => ""),
  );

const reported: ChannelListener = (message) => {
  const access = {
    permission: fieldOf(message, "permission"),
    resource: fieldOf(message, "resource"),
  };
  Effect.runFork(
    encodeAccess(access).pipe(
      Effect.map((line) => process.stderr.write(`${AUDIT_MARKER}${line}\n`)),
      Effect.ignore({ log: "Warn" }),
    ),
  );
};

pipe(
  SCOPES,
  Arr.map((scope) => {
    subscribe(`node:permission-model:${scope}`, reported);
    return scope;
  }),
);
