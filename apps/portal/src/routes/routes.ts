import { Schema } from "effect";
import { Route } from "effect/ui";

import { ACTIVITY_KINDS, FLOW_VIEWS, MonthSchema } from "#/config/index.ts";

/** @hime5 portal.routes.routes.kind */
const Kind = Schema.optional(Schema.Literals(ACTIVITY_KINDS));
/** @hime5 portal.routes.routes.lang */
const Lang = Schema.optional(Schema.Literal("ja"));
/** @hime5 portal.routes.routes.flow */
const Flow = Schema.optional(Schema.Literals(FLOW_VIEWS));
/** @hime5 portal.routes.routes.month */
const Month = Schema.optional(MonthSchema);
/** @hime5 portal.routes.routes.text */
const Text = Schema.optional(Schema.String);
/** @hime5 portal.routes.routes.page */
const Page = Schema.optional(Schema.Int);

/**
 * @hime5 portal.routes.routes.app-route
 * @stability experimental
 */
export const AppRoute = Route.union({
  Home: Route.make("/", { search: { kind: Kind } }),
  Timeline: Route.make("/timeline"),
  Records: Route.make("/records", { search: { keyword: Text } }),
  Memos: Route.make("/memos", { search: { project: Text, keyword: Text } }),
  Memo: Route.make("/memos/:project/:name", {
    params: { project: Schema.String, name: Schema.String },
  }),
  Weeks: Route.make("/weeks", { search: { project: Text, keyword: Text } }),
  Profile: Route.make("/profile", {
    search: { lang: Lang, scope: Text },
  }),
  Conversations: Route.make("/conversations"),
  Conversation: Route.make("/conversations/:session", {
    params: { session: Schema.String },
    search: { cursor: Page },
  }),
  Money: Route.make("/money", {
    search: {
      from: Month,
      to: Month,
      cursor: Text,
      account: Text,
      category: Text,
      flow: Flow,
    },
  }),
  Slides: Route.make("/slides", {
    search: { keyword: Text, tag: Text },
  }),
  Credentials: Route.make("/credentials"),
  Schedules: Route.make("/schedules"),
  Schedule: Route.make("/schedules/:id", { params: { id: Schema.String } }),
  Search: Route.make("/search", { search: { keyword: Text } }),
  NotFound: Route.make("/*"),
});

/** @stability experimental */
export type AppRouteValue = typeof AppRoute.Type;

/** @stability experimental */
export type MoneySearchValue = Extract<AppRouteValue, Readonly<{ _tag: "Money" }>>["search"];
