import { verbatim } from "@masseater.dev/plover";
import { Link, Text, Tone } from "@masseater.dev/plover/ui";
import type { HtmlElement } from "@masseater.dev/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { jstMinute } from "#/model/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { Row, TagList, rowsPage } from "#/ui/index.ts";
import { ReadSessions, placeOf, sizeOf } from "#/watashi/index.ts";
import type { SessionValue } from "#/watashi/index.ts";

const SessionRow = <Msg>({
  html,
  session,
}: Readonly<{ html: Html.H<Msg>; session: SessionValue }>): HtmlElement<Msg, "li"> => {
  const route = AppRoute.Conversation({ params: { session: session.sessionId }, search: {} });
  const link = Link(html, { href: AppRoute.print(route), tone: Tone.primary });
  return Row({
    html,
    lead: verbatim(jstMinute(session.lastAt)),
    children: [
      Text(link, { bold: true }).children(placeOf(session)),
      Text(html.p, { size: "xs", quiet: true, mono: true }).children(verbatim(session.cwd)),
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
  title: () => messages.text("conversationsTitle"),
  query: ReadSessions,
  rows: (html, { sessions }) => rowsOf({ html, sessions }),
});
