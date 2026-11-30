import { Query } from "@effect/ui";
import { Schema } from "effect";

import { Conversation } from "#/entities/watashi/model/conversation.ts";
import { PortalFailed } from "#/shared/api/index.ts";
import { FRESH } from "#/shared/config/index.ts";

/** @stability experimental */
export class ReadConversation extends Query.Service<ReadConversation>()(
  "watashi/ReadConversation",
  {
    args: { session: Schema.String, cursor: Schema.optional(Schema.Int) },
    success: Conversation,
    error: PortalFailed,
    ...FRESH,
  },
) {}
