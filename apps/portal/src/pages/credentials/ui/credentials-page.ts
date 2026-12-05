import { Html } from "@effect/ui/html";
import type { HtmlElement } from "@masseater.dev/effect-ui";
import type { CredentialState } from "@masseater.dev/portal-protocol";
import { Array as Arr, Schema, pipe } from "effect";

import { ReadCredentials } from "#/entities/credential/index.ts";
import { AppRoute } from "#/shared/routes/index.ts";
import { LoadedList, Row, RowList, Section } from "#/shared/ui/index.ts";

type Kind = CredentialState["kind"];

const KINDS: readonly Kind[] = ["key", "login"];

const TITLES: Readonly<Record<Kind, string>> = { key: "鍵", login: "ログイン" };

const STATUS: Readonly<Record<CredentialState["status"], string>> = {
  stored: "あり",
  missing: "なし",
};

const ACTIONS: Readonly<Record<Kind, Readonly<Record<CredentialState["status"], string>>>> = {
  key: { stored: "登録し直す", missing: "登録する" },
  login: { stored: "ログインし直す", missing: "ログインする" },
};

const CredentialRow = <Msg>({
  html,
  state,
}: Readonly<{ html: Html.H<Msg>; state: CredentialState }>): HtmlElement<Msg, "li"> => {
  const line = html.div
    .class("flex items-baseline justify-between gap-4")
    .children(
      html.p.class("min-w-0 font-mono text-sm break-all").children(state.id),
      html.a
        .class(
          "text-link data-[status=missing]:text-destructive shrink-0 text-xs underline underline-offset-3",
        )
        .attrs({ href: state.actionUrl, "data-status": state.status })
        .children(ACTIONS[state.kind][state.status]),
    );
  return Row({ html, lead: STATUS[state.status], children: [line] }).key(state.id);
};

const rowsOf = <Msg>({
  html,
  kind,
  states,
}: Readonly<{
  html: Html.H<Msg>;
  kind: Kind;
  states: readonly CredentialState[];
}>): readonly HtmlElement<Msg, "li">[] =>
  pipe(
    states,
    Arr.filter((state) => state.kind === kind),
    Arr.map((state) => CredentialRow({ html, state })),
  );

const CredentialSection = <Msg>({
  html,
  kind,
  states,
}: Readonly<{
  html: Html.H<Msg>;
  kind: Kind;
  states: readonly CredentialState[];
}>): HtmlElement<Msg, "section"> =>
  Section({
    html,
    title: TITLES[kind],
    children: [RowList({ html, label: TITLES[kind] }).children(rowsOf({ html, kind, states }))],
  }).key(kind);

const sections = <Msg>(
  html: Html.H<Msg>,
  states: readonly CredentialState[],
): HtmlElement<Msg, "div"> =>
  html.div.class("contents").children(
    pipe(
      KINDS,
      Arr.map((kind) => CredentialSection({ html, kind, states })),
    ),
  );

/** @stability experimental */
export const CredentialsPage = Html.component({
  name: "CredentialsPage",
  props: Schema.Struct({ route: AppRoute.subset(["Credentials"]) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: { credentials: { query: ReadCredentials, args: () => ({}) } },
}).make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    html.div.class("grid items-start gap-5 xl:grid-cols-2").children(
      LoadedList({
        html,
        result: html.queries.credentials,
        onEmpty: () => sections(html, []),
        onSuccess: (states) => sections(html, states),
      }),
    ),
});
