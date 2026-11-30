import { OVERWRITE, WRITE, registeredTool, toolSchemaOf } from "@masseater.dev/mcp-tool-call";
import type { McpServer } from "@modelcontextprotocol/server";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import { pipe } from "effect";

import {
  CorrectEntryInput,
  DeleteEntryInput,
  EntryOutput,
  ImportSheetPartsInput,
  ImportedSheetPartsOutput,
  MergeEntriesInput,
  RegisterVideoInput,
  RegisteredOutput,
  RemovedOutput,
} from "#/entities/catalog/index.ts";
import { runTool, runToolWith } from "#/shared/api/index.server.ts";
import type { CatalogRelations } from "#/shared/db/index.server.ts";

import { corrected, deleted, merged } from "./corrections.server.ts";
import { importSheetParts, liveSongSheet } from "./import-sheet.server.ts";
import { registerVideo } from "./register-video.server.ts";

export type Db = DrizzleD1Database<CatalogRelations>;

type Register = (server: McpServer) => McpServer;

const registerRegister = (db: Db): Register =>
  registeredTool(
    {
      name: "register_video",
      description:
        "Register a medley, collab or single with its whole part table in one write, matching songs and people by name.",
      inputSchema: toolSchemaOf(RegisterVideoInput),
      outputSchema: toolSchemaOf(RegisteredOutput),
      annotations: OVERWRITE,
    },
    (input) => runTool(db)(registerVideo(input)),
  );

const registerCorrect = (db: Db): Register =>
  registeredTool(
    {
      name: "correct_entry",
      description: "Change only the given fields of one song, video or part.",
      inputSchema: toolSchemaOf(CorrectEntryInput),
      outputSchema: toolSchemaOf(EntryOutput),
      annotations: WRITE,
    },
    (input) => runTool(db)(corrected(input)),
  );

const registerMerge = (db: Db): Register =>
  registeredTool(
    {
      name: "merge_entries",
      description: "Merge a duplicate song or person into the one to keep.",
      inputSchema: toolSchemaOf(MergeEntriesInput),
      outputSchema: toolSchemaOf(EntryOutput),
      annotations: OVERWRITE,
    },
    (input) => runTool(db)(merged(input)),
  );

const registerDelete = (db: Db): Register =>
  registeredTool(
    {
      name: "delete_entry",
      description: "Delete one song, video or part.",
      inputSchema: toolSchemaOf(DeleteEntryInput),
      outputSchema: toolSchemaOf(RemovedOutput),
      annotations: OVERWRITE,
    },
    (input) => runTool(db)(deleted(input)),
  );

const DEFAULT_IMPORT_LIMIT = 10;

const registerImportSheet = (db: Db): Register =>
  registeredTool(
    {
      name: "import_sheet_parts",
      description:
        "Fill the part tables of registered videos that have none from the community song list spreadsheet. The list gives each video's songs without an order. Videos that already have parts are never touched, so call it again until remaining is 0.",
      inputSchema: toolSchemaOf(ImportSheetPartsInput),
      outputSchema: toolSchemaOf(ImportedSheetPartsOutput),
      annotations: { readOnlyHint: false, destructiveHint: false, openWorldHint: true },
    },
    ({ limit }) => runToolWith(liveSongSheet)(db)(importSheetParts(limit ?? DEFAULT_IMPORT_LIMIT)),
  );

export const registerEditTools =
  (db: Db) =>
  (server: McpServer): McpServer =>
    pipe(
      server,
      registerRegister(db),
      registerCorrect(db),
      registerMerge(db),
      registerDelete(db),
      registerImportSheet(db),
    );
