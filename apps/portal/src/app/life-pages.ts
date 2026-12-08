import { page } from "@masseater.dev/plover";
import type { PageMap } from "@masseater.dev/plover";

import { ConversationPage } from "#/features/conversation/index.ts";
import { ConversationsPage } from "#/features/conversations/index.ts";
import { ProfilePage } from "#/features/profile/index.ts";
import { TimelinePage } from "#/features/timeline/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";

import { described } from "./page-head.ts";

/** @hime5 portal.life-pages.life-pages @stability experimental */
export const lifePages: Pick<
  PageMap<typeof AppRoute>,
  "Timeline" | "Profile" | "Conversations" | "Conversation"
> = {
  Timeline: page(TimelinePage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described("出来事を時系列で並べた年表です。"),
  }),
  Profile: page(ProfilePage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described("記録から組み立てた人物像です。"),
  }),
  Conversations: page(ConversationsPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described("AI との会話履歴の一覧です。"),
  }),
  Conversation: page(ConversationPage, {
    props: (route) => ({ route }),
    key: AppRoute.printPath,
    head: described("AI との会話を 1 件ずつ読みます。"),
  }),
};
