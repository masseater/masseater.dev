import { Effect, Option } from "effect";

import { getPerson } from "#/entities/person/index.server.ts";
import { served } from "#/features/read-catalog/lib/served.server.ts";
import type { ById } from "#/features/read-catalog/lib/served.server.ts";

import { ReadPerson } from "./read-person.ts";

/** @stability experimental */
export const ReadPersonLive = ReadPerson.toLayer(
  served(({ id }: ById) => getPerson(id).pipe(Effect.map(Option.getOrNull))),
);
