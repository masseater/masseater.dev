import { Option, Record as Rec } from "effect";

import { Profile } from "#/entities/watashi/model/profile.ts";
import { RECENT_SESSION_LIMIT, Sessions } from "#/entities/watashi/model/session.ts";
import { rpcBody, served } from "#/shared/api/index.server.ts";

import { ReadConversation } from "./read-conversation.ts";
import { ReadProfile } from "./read-profile.ts";
import { ReadSessions } from "./read-sessions.ts";
import { conversation } from "./watashi-reads.server.ts";

const RECENT_SESSIONS = { limit: RECENT_SESSION_LIMIT } as const;

/** @stability experimental */
export const ReadProfileLive = ReadProfile.toLayer(
  served(() => rpcBody({ schema: Profile, call: ({ WATASHI }) => WATASHI.profile() })),
);

/** @stability experimental */
export const ReadSessionsLive = ReadSessions.toLayer(
  served(() =>
    rpcBody({ schema: Sessions, call: ({ WATASHI }) => WATASHI.conversationRead(RECENT_SESSIONS) }),
  ),
);

/** @stability experimental */
export const ReadConversationLive = ReadConversation.toLayer(
  served(({ session, cursor }: Readonly<{ session: string; cursor?: number | undefined }>) =>
    conversation({
      sessionId: session,
      ...Rec.getSomes({ cursor: Option.fromUndefinedOr(cursor) }),
    }),
  ),
);
