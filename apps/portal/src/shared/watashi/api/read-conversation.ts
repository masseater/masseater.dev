import { Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";
import { Conversation } from "#/shared/watashi/model/conversation.ts";

/** @stability experimental */
export class ReadConversation extends Query.Service<ReadConversation>()({
  args: { session: Schema.String, cursor: Schema.optional(Schema.Int) },
  success: Conversation,
  error: PortalFailed,
  ...FRESH,
}) {}
