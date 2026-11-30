import type { Html } from "@effect/ui/html";
import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, pipe } from "effect";

import { ReadSessions, placeOf, sizeOf } from "#/entities/watashi/index.ts";
import type { SessionValue } from "#/entities/watashi/index.ts";
import { jstMinute } from "#/shared/model/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { Row, TagList, rowsPage } from "#/shared/ui/index.ts";

const SessionRow = <Msg>({
  html,
  session,
}: Readonly<{ html: Html.H<Msg>; session: SessionValue }>): HtmlElement<Msg, "li"> => {
  const route = AppRoute.Conversation({ params: { session: session.sessionId }, search: {} });
  return Row({
    html,
    lead: jstMinute(session.lastAt),
    children: [
      RouteLink({ html, routes: AppRoute, route })
        .class("text-link font-bold break-all underline underline-offset-3")
        .children(placeOf(session)),
      html.p.class("text-muted-foreground font-mono text-xs break-all").children(session.cwd),
      TagList({ html, tags: [session.source, sizeOf(session)] }),
    ],
  }).key(session.sessionId);
};

const rowsOf = <Msg>({
  html,
  sessions,
}: Readonly<{
  html: Html.H<Msg>;
  sessions: readonly SessionValue[];
}>): readonly HtmlElement<Msg, "li">[] =>
  pipe(
    sessions,
    Arr.map((session) => SessionRow({ html, session })),
  );

/** @stability experimental */
export const ConversationsPage = rowsPage({
  name: "ConversationsPage",
  route: AppRoute.subset(["Conversations"]),
  title: "Claude Code の会話",
  query: ReadSessions,
  rows: (html, { sessions }) => rowsOf({ html, sessions }),
});
