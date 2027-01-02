import type { Effect } from "effect";

import type { PortalFailed, Upstreams } from "#/api/index.server.ts";
import { rpcBody } from "#/api/index.server.ts";

import { Conversation } from "./conversation.ts";
import type { ConversationValue } from "./conversation.ts";

/** @hime5 portal.watashi-reads.server.owner-view */
const OWNER_VIEW = "owner";

export const conversation = (
  page: Readonly<{ sessionId: string; cursor?: number }>,
): Effect.Effect<ConversationValue, PortalFailed, Upstreams> =>
  rpcBody({
    schema: Conversation,
    call: ({ WATASHI }) => WATASHI.conversationRead({ ...page, view: OWNER_VIEW }),
  });
