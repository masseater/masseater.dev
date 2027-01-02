import { shown, verbatim } from "@r_masseater/plover";
import { Link, Text, tones, hrefOf } from "@r_masseater/plover/ui";
import { Array as Arr, Option, Schema, pipe } from "effect";
import { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { jstMinute } from "#/show-time/index.ts";
import { Row, RowList, Section } from "#/ui/index.ts";
import { ReadConversation } from "#/watashi/index.ts";
import type { ConversationValue, UtteranceValue } from "#/watashi/index.ts";

const UtteranceRow = <Msg>({
  html,
  utterance,
}: Readonly<{ html: Html.H<Msg>; utterance: UtteranceValue }>): ReturnType<
  Html.H<Msg>["li"]["attr"]
> =>
  Row({
    html,
    lead: verbatim(jstMinute(utterance.timestamp)),
    children: [Text(html.p, { size: "sm", preserve: true }).children(verbatim(utterance.text))],
  }).key(utterance.uuid);

const Utterances = <Msg>({
  html,
  utterances,
}: Readonly<{ html: Html.H<Msg>; utterances: readonly UtteranceValue[] }>):
  | ReturnType<Html.H<Msg>["p"]["attr"]>
  | ReturnType<Html.H<Msg>["ul"]["attr"]> =>
  Arr.match(utterances, {
    onEmpty: () =>
      Text(html.p, { size: "sm", quiet: true }).children(messages.text("conversationPageEmpty")),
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
}: Readonly<{ html: Html.H<Msg>; conversation: ConversationValue }>): ReturnType<
  Html.H<Msg>["a"]["attr"]
> | null =>
  pipe(
    Option.fromUndefinedOr(conversation.nextCursor),
    Option.map((cursor) =>
      Link(html, {
        href: hrefOf(
          AppRoute,
          AppRoute.Conversation({
            params: { session: conversation.sessionId },
            search: { cursor },
          }),
        ),
        tone: tones().primary,
      }).children(messages.text("conversationPageMore")),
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
    shown(html, html.queries.conversation, (conversation) =>
      Section({
        html,
        title: messages.text("conversationPageTitle"),
        meta: verbatim(conversation.sessionId),
        children: [
          Utterances({ html, utterances: conversation.utterances }),
          MoreLink({ html, conversation }),
        ],
      }),
    ),
});
