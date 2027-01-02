import type { McpServer } from "@modelcontextprotocol/server";
import { flow } from "effect";

import { registerSlideTools } from "#/search-slides/index.ts";
import type { SlideBindings } from "#/search-slides/index.ts";

import { registerBrokerTools } from "./broker-credentials/index.ts";
import type { BrokerBindings } from "./broker-credentials/index.ts";
import { registerDecideTools } from "./decide-choices/index.ts";
import type { DecideBindings } from "./decide-choices/index.ts";
import { registerSloppediaTools } from "./edit-sloppedia/index.ts";
import type { SloppediaBindings } from "./edit-sloppedia/index.ts";
import { registerAnalyticsTools } from "./query-analytics/index.ts";
import type { AnalyticsBindings } from "./query-analytics/index.ts";

/** @hime5 sundries.tools.bindings */
export type ToolBindings = AnalyticsBindings &
  BrokerBindings &
  DecideBindings &
  SlideBindings &
  SloppediaBindings;

export const registerTools = (env: ToolBindings): ((server: McpServer) => McpServer) =>
  flow(
    registerSloppediaTools(env),
    registerAnalyticsTools(env),
    registerSlideTools(env),
    registerBrokerTools(env),
    registerDecideTools(env),
  );
