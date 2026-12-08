import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, Schema, pipe } from "effect";
import { Html } from "effect/ui/html";

import { jstMinute } from "#/shared/model/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { Loaded, Row, RowList, Section } from "#/shared/ui/index.ts";
import { ReadConversation } from "#/shared/watashi/index.ts";
import type { ConversationValue, UtteranceValue } from "#/shared/watashi/index.ts";

/** @hime5 portal.conversation-page.text */
const TEXT = { title: "会話", label: "持ち主の発言", empty: "発言はない", more: "続き" } as const;

const UtteranceRow = <Msg>({
  html,
  utterance,
}: Readonly<{ html: Html.H<Msg>; utterance: UtteranceValue }>): HtmlElement<Msg, "li"> =>
  Row({
    html,
    lead: jstMinute(utterance.timestamp),
    children: [
      html.p
        .class("text-foreground text-sm leading-relaxed break-words whitespace-pre-wrap")
        .children(utterance.text),
    ],
  }).key(utterance.uuid);

const Utterances = <Msg>({
  html,
  utterances,
}: Readonly<{ html: Html.H<Msg>; utterances: readonly UtteranceValue[] }>):
  | HtmlElement<Msg, "p">
  | HtmlElement<Msg, "ul"> =>
  Arr.match(utterances, {
    onEmpty: () => html.p.class("text-muted-foreground text-sm").children(TEXT.empty),
    onNonEmpty: (spoken) =>
      RowList({ html, label: TEXT.label }).children(
        pipe(
          spoken,
          Arr.map((utterance) => UtteranceRow({ html, utterance })),
        ),
      ),
  });

const MoreLink = <Msg>({
  html,
  conversation,
}: Readonly<{ html: Html.H<Msg>; conversation: ConversationValue }>): HtmlElement<
  Msg,
  "a"
> | null =>
  pipe(
    Option.fromUndefinedOr(conversation.nextCursor),
    Option.map((cursor) =>
      RouteLink({
        html,
        routes: AppRoute,
        route: AppRoute.Conversation({
          params: { session: conversation.sessionId },
          search: { cursor },
        }),
      })
        .class("text-link self-end underline underline-offset-3")
        .children(TEXT.more),
    ),
    Option.getOrNull,
  );

/** @stability experimental */
export const ConversationPage = Html.component({
  name: "ConversationPage",
  props: Schema.Struct({ route: AppRoute.subset(["Conversation"]) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    conversation: {
      query: ReadConversation,
      args: ({ props }) => ({
        session: props.route.params.session,
        cursor: props.route.search.cursor,
      }),
    },
  },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    Loaded({
      html,
      result: html.queries.conversation,
      onSuccess: (conversation) =>
        Section({
          html,
          title: TEXT.title,
          meta: Option.some(conversation.sessionId),
          children: [
            Utterances({ html, utterances: conversation.utterances }),
            MoreLink({ html, conversation }),
          ],
        }),
    }),
});
