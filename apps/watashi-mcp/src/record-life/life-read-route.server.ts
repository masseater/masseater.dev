import type { Effect } from "effect";
import { Option, pipe } from "effect";

import type { StoreFailure } from "#/api/index.ts";
import type { Database } from "#/db/index.server.ts";
import { READ_RECORD } from "#/life-record/index.ts";
import type { LifeReadValue } from "#/life-record/index.ts";

import { lifeDigest } from "./life-digest.server.ts";
import type { Digest } from "./life-digest.server.ts";
import { lifeRead } from "./life-read.server.ts";
import type { LifePage } from "./life-read.server.ts";
import { lifeRevisions } from "./life-revisions.server.ts";
import type { RevisionHistory } from "./life-revisions.server.ts";

/** @hime5 watashi-mcp.record-life.life-read-route.life-answer */
export type LifeAnswer = Digest | LifePage | RevisionHistory;

const revisionsRef = (input: LifeReadValue): Option.Option<string> =>
  pipe(
    Option.fromUndefinedOr(input.ref),
    Option.filter(() => input.revisions === true),
  );

const listing = (input: LifeReadValue): Effect.Effect<LifeAnswer, StoreFailure, Database> => {
  if (input.record === READ_RECORD.digest) {
    return lifeDigest(input);
  }
  return lifeRead(input);
};

export const routeLifeRead = (
  input: LifeReadValue,
): Effect.Effect<LifeAnswer, StoreFailure, Database> =>
  Option.match(revisionsRef(input), {
    onSome: lifeRevisions,
    onNone: () => listing(input),
  });
