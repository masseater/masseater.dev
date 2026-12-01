import { WRITE, registeredTool, toolSchemaOf } from "@masseater.dev/mcp-tool-call";
import type { McpServer } from "@modelcontextprotocol/server";
import type { DrizzleD1Database } from "drizzle-orm/d1";

import { ImportSheetTableInput, ImportedSheetTableOutput } from "#/entities/catalog/index.ts";
import { runToolWith } from "#/shared/api/index.server.ts";
import type { CatalogRelations } from "#/shared/db/index.server.ts";

import { importSheetTable, liveSheetTable } from "./import-table.server.ts";

export const registerTableTool =
  (db: DrizzleD1Database<CatalogRelations>) =>
  (server: McpServer): McpServer =>
    registeredTool(
      {
        name: "import_sheet_table",
        description:
          "Write the song table of a registered video from a publicly readable Google Spreadsheet tab, so the rows never pass through the caller. Give the columns by index. Rows before from are skipped and at most limit rows are written, so call it again with next until it is absent.",
        inputSchema: toolSchemaOf(ImportSheetTableInput),
        outputSchema: toolSchemaOf(ImportedSheetTableOutput),
        annotations: { ...WRITE, openWorldHint: true },
      },
      (input) => runToolWith(liveSheetTable)(db)(importSheetTable(input)),
    )(server);
