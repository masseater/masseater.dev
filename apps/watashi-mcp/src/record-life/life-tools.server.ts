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
import type { Database } from "#/db/index.server.ts";
import {
  LifeRecallInput,
  LifeRecallOutput,
  LifeReviewInput,
  LifeReviewOutput,
  LifeTrendInput,
  LifeTrendOutput,
  LifeWriteInput,
  LifeWriteOutput,
} from "#/life-record/index.ts";

import { lifeDigest } from "./life-digest.server.ts";
import { lifeRecall } from "./life-recall.server.ts";
import { lifeTrend } from "./life-trend.server.ts";
import { writeLife } from "./life-write.server.ts";

const registerWrite = (runTool: ToolRun<Database>): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "life_write",
      description:
        "Write the owner's life records when the owner tells you about events, health, mood, meals, spending, people, media, plans, goals or reflections.",
      inputSchema: toolSchemaOf(LifeWriteInput),
      outputSchema: toolSchemaOf(LifeWriteOutput),
      annotations: overwriteHints(),
    },
    (input, ctx) =>
      writeLife({ actor: clientOf(ctx) })(input.records).pipe(
        runTool({ count: ({ written }) => written.length }),
      ),
  );

const registerRecall = (runTool: ToolRun<Database>): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "life_recall",
      description: "Find the owner's life records that match a question, or read one by its ref.",
      inputSchema: toolSchemaOf(LifeRecallInput),
      outputSchema: toolSchemaOf(LifeRecallOutput),
      annotations: readOnlyHints(),
    },
    (input) => lifeRecall(input).pipe(runTool({ count: one })),
  );

const registerReview = (runTool: ToolRun<Database>): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "life_review",
      description:
        "Review a period of the owner's life: what happened, open todos and plans, and goal progress.",
      inputSchema: toolSchemaOf(LifeReviewInput),
      outputSchema: toolSchemaOf(LifeReviewOutput),
      annotations: readOnlyHints(),
    },
    (input) => lifeDigest(input).pipe(runTool({ count: one })),
  );

const registerTrend = (runTool: ToolRun<Database>): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "life_trend",
      description:
        "Measure one metric or event kind over a period, compared with the previous period of the same length.",
      inputSchema: toolSchemaOf(LifeTrendInput),
      outputSchema: toolSchemaOf(LifeTrendOutput),
      annotations: readOnlyHints(),
    },
    (input) => lifeTrend(input).pipe(runTool({ count: one })),
  );

export const registerLifeTools =
  (runTool: ToolRun<Database>) =>
  (server: McpServer): McpServer =>
    pipe(
      server,
      registerWrite(runTool),
      registerRecall(runTool),
      registerReview(runTool),
      registerTrend(runTool),
    );
