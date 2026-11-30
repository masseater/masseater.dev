import { Html } from "@effect/ui/html";
import { RouteLink } from "@masseater.dev/effect-ui";
import { Array as Arr, Schema, pipe } from "effect";

import { ReadSessions, placeOf, sizeOf } from "#/entities/watashi/index.ts";
import { jstMinute } from "#/shared/model/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { Loaded, Row, RowList, Section, TagList } from "#/shared/ui/index.ts";

const LABEL = "Claude Code の会話";

/** @stability experimental */
export const ConversationsPage = Html.component({
  name: "ConversationsPage",
  props: Schema.Struct({ route: AppRoute.subset(["Conversations"]) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: { sessions: { query: ReadSessions, args: () => ({}) } },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    Section({
      html,
      title: LABEL,
      children: [
        Loaded({
          html,
          result: html.queries.sessions,
          onSuccess: ({ sessions }) =>
            RowList({ html, label: LABEL }).children(
              pipe(
                sessions,
                Arr.map((session) =>
                  Row({
                    html,
                    lead: jstMinute(session.lastAt),
                    children: [
                      RouteLink({
                        html,
                        routes: AppRoute,
                        route: AppRoute.Conversation({
                          params: { session: session.sessionId },
                          search: {},
                        }),
                      })
                        .class("text-link font-bold break-all underline underline-offset-3")
                        .children(placeOf(session)),
                      html.p
                        .class("text-muted-foreground font-mono text-xs break-all")
                        .children(session.cwd),
                      TagList({ html, tags: [session.source, sizeOf(session)] }),
                    ],
                  }).key(session.sessionId),
                ),
              ),
            ),
        }),
      ],
    }),
});
