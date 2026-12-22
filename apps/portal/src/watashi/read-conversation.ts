import { ownerAccess, queryService } from "@r_masseater/plover";
import { Schema } from "effect";

import { PortalFailed } from "#/api/index.ts";
import { FRESH } from "#/config/index.ts";
import { Conversation } from "#/watashi/conversation.ts";

/** @stability experimental */
export class ReadConversation extends queryService<ReadConversation>()({
  access: ownerAccess(),
  args: { session: Schema.String, cursor: Schema.optional(Schema.Int) },
  success: Conversation,
  error: PortalFailed,
  ...FRESH,
}) {}
