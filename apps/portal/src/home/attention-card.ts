import type { CredentialStateSchema } from "@masseater.dev/portal-protocol";
import { verbatim } from "@r_masseater/plover";
import { Cluster, Icon, Link, Text, tones } from "@r_masseater/plover/ui";
import { Array as Arr, pipe } from "effect";
import type { Html } from "effect/ui/html";
import { CircleAlert } from "lucide";

import { missingOf } from "#/home/missing.ts";
import { AppRoute } from "#/routes/index.ts";
import { Card, RowList, messages } from "#/ui/index.ts";

import { LinkedHeader } from "./linked-header.ts";

type LocalizedText = ReturnType<typeof verbatim>;

type CredentialState = typeof CredentialStateSchema.Type;

/** @hime5 portal.attention-card.actions */
const ACTIONS: Readonly<Record<CredentialState["kind"], () => LocalizedText>> = {
  key: () => messages.text("registerKey"),
  login: () => messages.text("credentialSignIn"),
};

const AttentionRow = <Msg>({
  html,
  state,
}: Readonly<{ html: Html.H<Msg>; state: CredentialState }>): ReturnType<
  Html.H<Msg>["li"]["attr"]
> =>
  Text(Cluster(html.li.key(state.id), { gap: "sm", nowrap: true, padding: "xs" }), {
    size: "sm",
  }).children(
    Text(Icon(html, { node: CircleAlert, size: "sm" }), { tone: tones().warning }),
    Text(html.span, { mono: true, truncate: true }).children(verbatim(state.id)),
    Link(html, { href: state.actionUrl, external: true, tone: tones().primary }).children(
      ACTIONS[state.kind](),
    ),
  );

const AttentionList = <Msg>({
  html,
  missing,
}: Readonly<{
  html: Html.H<Msg>;
  missing: readonly CredentialState[];
}>): ReturnType<Html.H<Msg>["ul"]["attr"]> =>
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
}>): ReturnType<Html.H<Msg>["section"]["attr"]> =>
  Card(html).children(
    LinkedHeader({
      html,
      title: messages.text("attentionCardAttention"),
      label: messages.text("attentionCardAllCredentials"),
      route: AppRoute.Credentials(),
    }),
    Arr.match(missingOf(states), {
      onEmpty: () =>
        Text(html.p, { size: "sm", quiet: true }).children(messages.text("attentionCardClear")),
      onNonEmpty: (missing) => AttentionList({ html, missing }),
    }),
  );
