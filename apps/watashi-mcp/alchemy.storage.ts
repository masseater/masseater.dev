import { AnalyticsEngine } from "@alchemy.run/cloudflare";
import { japanBucket } from "@masseater.dev/cloudflare-account/japan-bucket";
import { japanDatabase } from "@masseater.dev/cloudflare-account/japan-database";
import { Effect, Option } from "effect";

import { PREFIX } from "./src/shared/config/app-name.ts";
import { CONVERSATION_UPLOAD_DATASET, TOOL_CALL_DATASET } from "./src/shared/config/index.ts";

/** @hime5 watashi-mcp.alchemy.storage.storage */
export const storage = Effect.gen(function* storage() {
  const DB = yield* japanDatabase("DB", {
    name: Option.some(`${PREFIX}db`),
    migrations: "./drizzle",
  });
  const TOOL_CALLS = yield* AnalyticsEngine.Dataset("ToolCalls", { dataset: TOOL_CALL_DATASET });
  const CONVERSATIONS = yield* japanBucket("Conversations", {
    name: `${PREFIX}conversations`,
    lifecycleRules: Option.none(),
  });
  const CONVERSATION_UPLOADS = yield* AnalyticsEngine.Dataset("ConversationUploads", {
    dataset: CONVERSATION_UPLOAD_DATASET,
  });
  return { DB, TOOL_CALLS, CONVERSATIONS, CONVERSATION_UPLOADS };
});
