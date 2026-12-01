import { Array as Arr, Effect, Option, pipe } from "effect";

import { listPeople } from "#/entities/person/index.server.ts";
import { aliasesBy } from "#/features/read-catalog/lib/aliases.ts";
import { served } from "#/features/read-catalog/lib/served.server.ts";
import { fromCatalog } from "#/shared/db/index.server.ts";
import { personAlias } from "#/shared/db/index.ts";

import { ReadPeople } from "./read-people.ts";

const peopleWithAliases = Effect.all(
  [
    listPeople(Option.none()),
    fromCatalog((db) =>
      db.select({ owner: personAlias.personId, alias: personAlias.alias }).from(personAlias),
    ),
  ],
  { concurrency: "unbounded" },
).pipe(
  Effect.map(([people, aliases]) => {
    const aliasesOf = aliasesBy(aliases);
    return pipe(
      people,
      Arr.map((found) => Object.assign(found, { aliases: aliasesOf(found.id) })),
    );
  }),
);

/** @stability experimental */
export const ReadPeopleLive = ReadPeople.toLayer(served(() => peopleWithAliases));
