import { RouteLink } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import { Array as Arr, Option, Schema, pipe } from "effect";
import { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { jstMinute } from "#/model/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { Loaded, Row, RowList, Section } from "#/ui/index.ts";
import { ReadConversation } from "#/watashi/index.ts";
import type { ConversationValue, UtteranceValue } from "#/watashi/index.ts";

const UtteranceRow = <Msg>({
  html,
  utterance,
}: Readonly<{ html: Html.H<Msg>; utterance: UtteranceValue }>): HtmlElement<Msg, "li"> =>
  Row({
    html,
    lead: verbatim(jstMinute(utterance.timestamp)),
    children: [
      html.p
        .class("text-foreground text-sm leading-relaxed break-words whitespace-pre-wrap")
        .children(verbatim(utterance.text)),
    ],
  }).key(utterance.uuid);

const Utterances = <Msg>({
  html,
  utterances,
}: Readonly<{ html: Html.H<Msg>; utterances: readonly UtteranceValue[] }>):
  | HtmlElement<Msg, "p">
  | HtmlElement<Msg, "ul"> =>
  Arr.match(utterances, {
    onEmpty: () =>
      html.p
        .class("text-muted-foreground text-sm")
        .children(messages.text("conversationPageEmpty")),
    onNonEmpty: (spoken) =>
      RowList({ html, label: messages.text("conversationPageLabel") }).children(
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
        .children(messages.text("conversationPageMore")),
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
          title: messages.text("conversationPageTitle"),
          meta: verbatim(conversation.sessionId),
          children: [
            Utterances({ html, utterances: conversation.utterances }),
            MoreLink({ html, conversation }),
          ],
        }),
    }),
});
