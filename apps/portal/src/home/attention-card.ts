import { Icon } from "@masseater.dev/effect-ui";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import type { CredentialState } from "@masseater.dev/portal-protocol";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";
import { CircleAlert } from "lucide";

import { missingOf } from "#/home/missing.ts";
import { AppRoute } from "#/routes/index.ts";
import { Card, RowList, messages } from "#/ui/index.ts";

import { LinkedHeader } from "./linked-header.ts";

/** @hime5 portal.attention-card.actions */
const ACTIONS: Readonly<Record<CredentialState["kind"], () => LocalizedText>> = {
  key: () => messages.text("registerKey"),
  login: () => messages.text("credentialSignIn"),
};

const AttentionRow = <Msg>({
  html,
  state,
}: Readonly<{ html: Html.H<Msg>; state: CredentialState }>): HtmlElement<Msg, "li"> =>
  html.li
    .key(state.id)
    .class("flex items-center gap-2 py-2 text-sm")
    .children(
      Icon({ html, node: CircleAlert }).class("text-warning size-4 shrink-0"),
      html.span.class("min-w-0 flex-1 truncate font-mono").children(verbatim(state.id)),
      html.a
        .class("text-link shrink-0 underline underline-offset-3")
        .attr("href", state.actionUrl)
        .children(ACTIONS[state.kind]()),
    );

const AttentionList = <Msg>({
  html,
  missing,
}: Readonly<{
  html: Html.H<Msg>;
  missing: readonly CredentialState[];
}>): HtmlElement<Msg, "ul"> =>
  RowList({ html, label: messages.text("attentionCardAttention") }).children(
    pipe(
      missing,
      Arr.map((state) => AttentionRow({ html, state })),
    ),
  );

/** @stability experimental */
export const AttentionCard = <Msg>({
  html,
  states,
}: Readonly<{
  html: Html.H<Msg>;
  states: readonly CredentialState[];
}>): HtmlElement<Msg, "section"> =>
  Card(html).children(
    LinkedHeader({
      html,
      title: messages.text("attentionCardAttention"),
      label: messages.text("attentionCardAllCredentials"),
      route: AppRoute.Credentials(),
    }),
    Arr.match(missingOf(states), {
      onEmpty: () =>
        html.p.class("text-muted-foreground text-sm").children(messages.text("attentionCardClear")),
      onNonEmpty: (missing) => AttentionList({ html, missing }),
    }),
  );
