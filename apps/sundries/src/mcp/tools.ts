import { McpServer } from "@modelcontextprotocol/server";
import { pipe } from "effect";

import { registerBrokerTools } from "#/broker-credentials/index.ts";
import type { BrokerBindings } from "#/broker-credentials/index.ts";
import { SERVER_NAME } from "#/config/index.ts";
import { registerDecideTools } from "#/decide-choices/index.ts";
import type { DecideBindings } from "#/decide-choices/index.ts";
import { registerSashiTools } from "#/edit-sashi/index.ts";
import type { SashiBindings } from "#/edit-sashi/index.ts";
import { registerSloppediaTools } from "#/edit-sloppedia/index.ts";
import type { SloppediaBindings } from "#/edit-sloppedia/index.ts";
import { registerAnalyticsTools } from "#/query-analytics/index.ts";
import type { AnalyticsBindings } from "#/query-analytics/index.ts";
import { registerSlideTools } from "#/search-slides/index.ts";
import type { SlideBindings } from "#/search-slides/index.ts";

/** @hime5 sundries.tools.server-info */
const SERVER_INFO = { name: SERVER_NAME, version: "0.0.0" };

export const serverOf = (): McpServer => new McpServer(SERVER_INFO);

/** @hime5 sundries.tools.bindings */
export type ToolBindings = AnalyticsBindings &
  BrokerBindings &
  DecideBindings &
  SashiBindings &
  SlideBindings &
  SloppediaBindings;

export const registerTools = (env: ToolBindings): McpServer =>
  pipe(
    serverOf(),
    registerSloppediaTools(env),
    registerSashiTools(env),
    registerAnalyticsTools(env),
    registerSlideTools(env),
    registerBrokerTools(env),
    registerDecideTools(env),
  );
