import { page } from "@r_masseater/plover";
import type { pages } from "@r_masseater/plover";

import { ConversationPage } from "#/conversation/index.ts";
import { ConversationsPage } from "#/conversations/index.ts";
import { ProfilePage } from "#/profile/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { TimelinePage } from "#/timeline/index.ts";

import { described } from "./page-head.ts";

/**
 * @hime5 portal.life-pages.life-pages
 * @stability experimental
 */
export const lifePages: Pick<
  Parameters<typeof pages<typeof AppRoute, "private">>[1]["pages"],
  "Timeline" | "Profile" | "Conversations" | "Conversation"
> = {
  Timeline: page(TimelinePage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described((catalog) => catalog.text("descTimeline")),
  }),
  Profile: page(ProfilePage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described((catalog) => catalog.text("descProfile")),
  }),
  Conversations: page(ConversationsPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described((catalog) => catalog.text("descConversations")),
  }),
  Conversation: page(ConversationPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described((catalog) => catalog.text("descConversation")),
  }),
};
