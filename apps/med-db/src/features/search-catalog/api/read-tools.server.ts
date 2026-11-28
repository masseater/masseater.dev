import { READ_ONLY, registeredTool, toolSchemaOf } from "@masseater.dev/mcp-tool-call";
import type { McpServer } from "@modelcontextprotocol/server";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { pipe } from "effect";

import { FindInput, FoundOutput } from "#/entities/catalog/index.ts";
import { runTool } from "#/shared/api/index.server.ts";
import type { CatalogRelations } from "#/shared/db/index.server.ts";

import { findCatalog } from "./find-catalog.server.ts";
import { registerGetEntry } from "./get-entry-tool.server.ts";

const registerFind =
  (db: DrizzleD1Database<CatalogRelations>) =>
  (server: McpServer): McpServer =>
    registeredTool(
      {
        name: "find_catalog",
        description:
          "Find songs, videos and people by name, or return the catalog counts when query is empty.",
        inputSchema: toolSchemaOf(FindInput),
        outputSchema: toolSchemaOf(FoundOutput),
        annotations: READ_ONLY,
      },
      (input) => runTool(db)(findCatalog(input)),
    )(server);

export const registerReadTools =
  (db: DrizzleD1Database<CatalogRelations>) =>
  (server: McpServer): McpServer =>
    pipe(server, registerFind(db), registerGetEntry(db));
