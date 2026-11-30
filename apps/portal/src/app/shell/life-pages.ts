import type { Html } from "@effect/ui/html";

import { ConversationPage } from "#/pages/conversation/index.ts";
import { ConversationsPage } from "#/pages/conversations/index.ts";
import { ProfilePage } from "#/pages/profile/index.ts";
import { TimelinePage } from "#/pages/timeline/index.ts";

import { mount } from "./mount-page.ts";
import type { Pages } from "./mount-page.ts";
import type { ShellMessageValue } from "./shell-message.ts";

/** @stability experimental */
export const lifePages = (
  html: Html.H<ShellMessageValue>,
): Pages<"Timeline" | "Profile" | "Conversations" | "Conversation"> => ({
  Timeline: mount(html, TimelinePage),
  Profile: mount(html, ProfilePage),
  Conversations: mount(html, ConversationsPage),
  Conversation: mount(html, ConversationPage),
});
