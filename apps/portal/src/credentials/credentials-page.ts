import type { CredentialStateSchema } from "@masseater.dev/portal-protocol";
import { shown, together, verbatim } from "@r_masseater/plover";
import { Cluster, Code, Grid, Link, Stack, Text, tones } from "@r_masseater/plover/ui";
import type { Mark } from "@r_masseater/plover/ui";
import { Array as Arr, Schema, pipe } from "effect";
import { Html } from "effect/ui/html";

import { ReadAgentToken, ReadCredentials } from "#/credential/index.ts";
import { AppRoute } from "#/routes/index.ts";
import { Row, RowList, Section, messages } from "#/ui/index.ts";

type LocalizedText = ReturnType<typeof verbatim>;

type RegisteredTone = Parameters<typeof Mark>[1]["tone"];

type CredentialState = typeof CredentialStateSchema.Type;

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

const toneOf = (status: CredentialState["status"]): RegisteredTone => {
  if (status === "missing") {
    return tones().destructive;
  }
  return tones().primary;
};

const CredentialRow = <Msg>({
  html,
  state,
}: Readonly<{ html: Html.H<Msg>; state: CredentialState }>): ReturnType<
  Html.H<Msg>["li"]["attr"]
> => {
  const action = Link(html, { href: state.actionUrl, external: true, tone: toneOf(state.status) });
  const line = Cluster(html.div, { gap: "md", align: "baseline", justify: "between" }).children(
    Text(html.p, { size: "sm", mono: true }).attr("translate", "no").children(verbatim(state.id)),
    Text(action, { size: "xs" }).children(ACTIONS[state.kind][state.status]()),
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
}>): readonly ReturnType<Html.H<Msg>["li"]["attr"]>[] =>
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
}>): ReturnType<Html.H<Msg>["section"]["attr"]> =>
  Section({
    html,
    title: TITLES[kind](),
    children: [RowList({ html, label: TITLES[kind]() }).children(rowsOf({ html, kind, states }))],
  }).key(kind);

const sections = <Msg>(
  html: Html.H<Msg>,
  states: readonly CredentialState[],
): ReturnType<Html.H<Msg>["div"]["attr"]> =>
  Stack(html.div, { gap: "lg" }).children(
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
}>): ReturnType<Html.H<Msg>["li"]["attr"]> =>
  Row({
    html,
    lead: verbatim(variable),
    children: [
      Text(html.p, { size: "xs", quiet: true })
        .attr("translate", "no")
        .children(verbatim(`Custom Header ${header}`)),
      Code(html.code).attr("translate", "no").children(verbatim(value)),
    ],
  }).key(variable);

const AgentSection = <Msg>({
  html,
  token,
}: Readonly<{ html: Html.H<Msg>; token: AgentToken }>): ReturnType<
  Html.H<Msg>["section"]["attr"]
> => {
  const hosts = messages.text("agentHosts", { host: verbatim(AGENT_HOST) });
  return Section({
    html,
    title: messages.text("agentTitle"),
    children: [
      Text(html.p, { size: "sm", quiet: true }).children(hosts),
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
    Grid(html.div, { gap: "lg", min: "lg" }).children(
      shown(html, together({ states: html.queries.credentials }), ({ states }) =>
        sections(html, states),
      ),
      shown(html, html.queries.agent, (token) => AgentSection({ html, token })),
    ),
});
