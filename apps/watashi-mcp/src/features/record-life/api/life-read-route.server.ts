import type { Effect } from "effect";
import { Option, pipe } from "effect";

import type { StoreFailure } from "#/shared/api/index.ts";
import type { Database } from "#/shared/db/index.server.ts";
import { READ_RECORD } from "#/shared/life-record/index.ts";
import type { LifeReadValue, Body } from "#/shared/life-record/index.ts";

import { lifeDigest } from "./life-digest.server.ts";
import { lifeRead } from "./life-read.server.ts";
import { lifeRevisions } from "./life-revisions.server.ts";

const revisionsRef = (input: LifeReadValue): Option.Option<string> =>
  pipe(
    Option.fromUndefinedOr(input.ref),
    Option.filter(() => input.revisions === true),
  );

const listing = (input: LifeReadValue): Effect.Effect<Body, StoreFailure, Database> => {
  if (input.record === READ_RECORD.digest) {
    return lifeDigest(input);
  }
  return lifeRead(input);
};

export const routeLifeRead = (input: LifeReadValue): Effect.Effect<Body, StoreFailure, Database> =>
  Option.match(revisionsRef(input), {
    onSome: lifeRevisions,
    onNone: () => listing(input),
  });
