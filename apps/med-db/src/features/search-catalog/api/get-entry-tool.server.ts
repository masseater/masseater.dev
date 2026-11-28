import { READ_ONLY, registeredTool, toolSchemaOf } from "@masseater.dev/mcp-tool-call";
import type { McpServer } from "@modelcontextprotocol/server";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { Effect, Match } from "effect";

import { EntryOutput, GetEntryInput } from "#/entities/catalog/index.ts";
import { getPerson } from "#/entities/person/index.server.ts";
import { getSong } from "#/entities/song/index.server.ts";
import { getVideo } from "#/entities/video/index.server.ts";
import { orMissing, runTool } from "#/shared/api/index.server.ts";
import type { CatalogRelations } from "#/shared/db/index.server.ts";

const entryOf = Effect.fn("mcp.catalog.entry")(function* entryOf(input: typeof GetEntryInput.Type) {
  const detail = yield* Match.value(input.entry).pipe(
    Match.when("song", () => getSong(input.id).pipe(orMissing("song not found"))),
    Match.when("video", () => getVideo(input.id).pipe(orMissing("video not found"))),
    Match.when("person", () => getPerson(input.id).pipe(orMissing("person not found"))),
    Match.exhaustive,
  );
  return { entry: input.entry, detail };
});

export const registerGetEntry =
  (db: DrizzleD1Database<CatalogRelations>) =>
  (server: McpServer): McpServer =>
    registeredTool(
      {
        name: "get_entry",
        description:
          "Return one song, video or person with its links: a song's uses, a video's part table and quotes, a person's parts.",
        inputSchema: toolSchemaOf(GetEntryInput),
        outputSchema: toolSchemaOf(EntryOutput),
        annotations: READ_ONLY,
      },
      (input) => runTool(db)(entryOf(input)),
    )(server);
