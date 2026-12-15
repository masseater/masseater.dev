import { Access, Query } from "@masseater.dev/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { Conversation } from "#/watashi/conversation.ts";

/** @stability experimental */
export class ReadConversation extends Query.Service<ReadConversation>()({
  access: Access.owner,
  args: { session: Schema.String, cursor: Schema.optional(Schema.Int) },
  success: Conversation,
  error: PortalFailed,
  ...FRESH,
}) {}
