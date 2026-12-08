import { Effect, Option } from "effect";

import { getPerson } from "#/shared/person/index.server.ts";
import { served } from "#/shared/read-catalog/lib/served.server.ts";
import type { ById } from "#/shared/read-catalog/lib/served.server.ts";

import { ReadPerson } from "./read-person.ts";

/** @hime5 med-db.read-person.server.read-person-live @stability experimental */
export const ReadPersonLive = ReadPerson.toLayer(
  served(({ id }: ById) => getPerson(id).pipe(Effect.map(Option.getOrNull))),
);
