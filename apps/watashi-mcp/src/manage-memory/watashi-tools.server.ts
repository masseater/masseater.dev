import {
  one,
  overwriteHints,
  readOnlyHints,
  clientOf,
  toolSchemaOf,
  registeredTool,
} from "@masseater.dev/mcp-tool-call";
import type { McpServer } from "@modelcontextprotocol/server";
import { pipe } from "effect";

import type { ToolRun } from "#/api/index.server.ts";
import {
  MemoryReadOutput,
  MemoryReadToolInput,
  MemoryReviseInput,
  MemoryWriteToolInput,
  ProfileInput,
  ProfileOutput,
} from "#/memory/index.ts";

import { readMemory } from "./memory-read.server.ts";
import { reviseMemo, saveMemo } from "./memory-saved.server.ts";
import { watashiProfile } from "./profile-read.server.ts";
import type { ProfileServices } from "./profile-read.server.ts";

const registerMemoryWrite = (
  runTool: ToolRun<ProfileServices>,
): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "memory_write",
      description:
        "Save an AI work memo, a finding with sources or a decision, replacing the memo of the same name.",
      inputSchema: toolSchemaOf(MemoryWriteToolInput),
      outputSchema: toolSchemaOf(MemoryReadOutput),
      annotations: overwriteHints(),
    },
    (input, ctx) => saveMemo({ actor: clientOf(ctx) })(input).pipe(runTool({ count: one })),
  );

const registerMemoryRead = (
  runTool: ToolRun<ProfileServices>,
): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "memory_read",
      description: "Find AI work memos across Projects, or read one by project and name.",
      inputSchema: toolSchemaOf(MemoryReadToolInput),
      outputSchema: toolSchemaOf(MemoryReadOutput),
      annotations: readOnlyHints(),
    },
    (input) => readMemory(input).pipe(runTool({ count: one })),
  );

const registerMemoryRevise = (
  runTool: ToolRun<ProfileServices>,
): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "memory_revise",
      description:
        "Retract an AI work memo with a reason, restore it to an earlier revision, or unrestrict it.",
      inputSchema: toolSchemaOf(MemoryReviseInput),
      outputSchema: toolSchemaOf(MemoryReadOutput),
      annotations: overwriteHints(),
    },
    (input, ctx) => reviseMemo({ actor: clientOf(ctx) })(input).pipe(runTool({ count: one })),
  );

const registerProfile = (runTool: ToolRun<ProfileServices>): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "profile",
      description:
        "Return USER.md, the owner's profile for agents, or only the traits related to a topic.",
      inputSchema: toolSchemaOf(ProfileInput),
      outputSchema: toolSchemaOf(ProfileOutput),
      annotations: readOnlyHints(),
    },
    (input) => watashiProfile(input).pipe(runTool({ count: one })),
  );

export const registerWatashiTools =
  (runTool: ToolRun<ProfileServices>) =>
  (server: McpServer): McpServer =>
    pipe(
      server,
      registerMemoryWrite(runTool),
      registerMemoryRead(runTool),
      registerMemoryRevise(runTool),
      registerProfile(runTool),
    );
