import type { HtmlElement } from "@masseater.dev/effect-ui";
import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";
import type { CredentialState } from "@masseater.dev/portal-protocol";
import { Array as Arr, Schema, pipe } from "effect";
import { Html } from "effect/ui/html";

import { ReadAgentToken, ReadCredentials } from "#/credential/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { Loaded, LoadedList, Row, RowList, Section, messages } from "#/ui/index.ts";

type Kind = CredentialState["kind"];

/** @hime5 portal.credentials-page.kinds */
const KINDS: readonly Kind[] = ["key", "login"];

/** @hime5 portal.credentials-page.titles */
const TITLES: Readonly<Record<Kind, () => LocalizedText>> = {
  key: () => messages.text("credentialKey"),
  login: () => messages.text("credentialLogin"),
};

/** @hime5 portal.credentials-page.status */
const STATUS: Readonly<Record<CredentialState["status"], () => LocalizedText>> = {
  stored: () => messages.text("credentialStored"),
  missing: () => messages.text("credentialMissing"),
};

/** @hime5 portal.credentials-page.actions */
const ACTIONS: Readonly<
  Record<Kind, Readonly<Record<CredentialState["status"], () => LocalizedText>>>
> = {
  key: {
    stored: () => messages.text("credentialRekey"),
    missing: () => messages.text("credentialAddKey"),
  },
  login: {
    stored: () => messages.text("credentialRelogin"),
    missing: () => messages.text("credentialSignIn"),
  },
};

const CredentialRow = <Msg>({
  html,
  state,
}: Readonly<{ html: Html.H<Msg>; state: CredentialState }>): HtmlElement<Msg, "li"> => {
  const line = html.div
    .class("flex items-baseline justify-between gap-4")
    .children(
      html.p
        .class("min-w-0 font-mono text-sm break-all")
        .attr("translate", "no")
        .children(verbatim(state.id)),
      html.a
        .class(
          "text-link data-[status=missing]:text-destructive shrink-0 text-xs underline underline-offset-3",
        )
        .attrs({ href: state.actionUrl, "data-status": state.status })
        .children(ACTIONS[state.kind][state.status]()),
    );
  return Row({ html, lead: STATUS[state.status](), children: [line] }).key(state.id);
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
    title: TITLES[kind](),
    children: [RowList({ html, label: TITLES[kind]() }).children(rowsOf({ html, kind, states }))],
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

/** @hime5 portal.credentials-page.agent-host */
const AGENT_HOST = "mcp.masseater.dev";

/** @hime5 portal.credentials.credentials-page.agent-token */
type AgentToken = Readonly<{ clientId: string; clientSecret: string }>;

const AgentRow = <Msg>({
  html,
  header,
  variable,
  value,
}: Readonly<{
  html: Html.H<Msg>;
  header: string;
  variable: string;
  value: string;
}>): HtmlElement<Msg, "li"> =>
  Row({
    html,
    lead: verbatim(variable),
    children: [
      html.p
        .class("text-muted-foreground text-xs")
        .attr("translate", "no")
        .children(verbatim(`Custom Header ${header}`)),
      html.code
        .class("font-mono text-sm break-all select-all")
        .attr("translate", "no")
        .children(verbatim(value)),
    ],
  }).key(variable);

const AgentSection = <Msg>({
  html,
  token,
}: Readonly<{ html: Html.H<Msg>; token: AgentToken }>): HtmlElement<Msg, "section"> => {
  const hosts = messages.text("agentHosts", { host: verbatim(AGENT_HOST) });
  return Section({
    html,
    title: messages.text("agentTitle"),
    children: [
      html.p.class("text-muted-foreground text-sm").children(hosts),
      RowList({ html, label: messages.text("agentTitle") }).children([
        AgentRow({
          html,
          header: "CF-Access-Client-Id",
          variable: "MCP_ACCESS_CLIENT_ID",
          value: token.clientId,
        }),
        AgentRow({
          html,
          header: "CF-Access-Client-Secret",
          variable: "MCP_ACCESS_CLIENT_SECRET",
          value: token.clientSecret,
        }),
      ]),
    ],
  }).key("agent");
};

/** @stability experimental */
export const CredentialsPage = Html.component({
  name: "CredentialsPage",
  props: Schema.Struct({ route: AppRoute.subset(["Credentials"]) }),
  model: Schema.Struct({}),
  message: Schema.Never,
  queries: {
    credentials: { query: ReadCredentials, args: () => ({}) },
    agent: { query: ReadAgentToken, args: () => ({}) },
  },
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
      Loaded({
        html,
        result: html.queries.agent,
        onSuccess: (token) => AgentSection({ html, token }),
      }),
    ),
});
