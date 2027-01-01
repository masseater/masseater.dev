import { shown, together } from "@r_masseater/plover";
import { Grid } from "@r_masseater/plover/ui";
import { Option, Redacted, Schema } from "effect";
import { Html } from "effect/ui/html";

import { messages } from "#/config/index.ts";
import { ReadAgentToken, ReadClaudeAccounts, ReadCredentials } from "#/credential/index.ts";
import { AppRoute } from "#/routes/index.ts";

import { ClaudeSection } from "./claude-section.ts";
import type { Registering } from "./claude-section.ts";
import { AgentSection, CredentialSections } from "./credential-sections.ts";
import { CredentialsMessage, registerRoutine } from "./credentials-message.ts";

/** @hime5 portal.credentials-page.blank */
const BLANK: Registering = {
  account: "",
  triggerId: "",
  token: Redacted.make(""),
  failure: Option.none(),
};

/** @stability experimental */
export const CredentialsPage = Html.component({
  name: "CredentialsPage",
  props: Schema.Struct({ route: AppRoute.subset(["Credentials"]) }),
  model: Schema.Struct({
    account: Schema.String,
    triggerId: Schema.String,
    token: Schema.Redacted(Schema.String),
    failure: Schema.Option(Schema.String),
  }),
  message: CredentialsMessage,
  queries: {
    credentials: { query: ReadCredentials, args: () => ({}) },
    claude: { query: ReadClaudeAccounts, args: () => ({}) },
    agent: { query: ReadAgentToken, args: () => ({}) },
  },
}).make({
  init: () => BLANK,
  update: {
    EditedAccount: (step, { value }) => step.evolve({ account: value }),
    EditedTrigger: (step, { value }) => step.evolve({ triggerId: value }),
    EditedToken: (step, { token }) => step.evolve({ token }),
    SubmittedRoutine: (step) =>
      step.evolve({ failure: Option.none() }).run(registerRoutine(step.model)),
    AnsweredRegister: (step, { registered }) => {
      if (registered) {
        return step.evolve(BLANK);
      }
      return step.evolve({ failure: Option.some(messages.text("claudeMalformed")) });
    },
    FailedRegister: (step, { text }) => step.evolve({ failure: Option.some(text) }),
  },
  view: (html, model) =>
    Grid(html.div, { gap: "lg", min: "lg" }).children(
      shown(html, together({ states: html.queries.credentials }), ({ states }) =>
        CredentialSections(html, states),
      ),
      shown(html, together({ accounts: html.queries.claude }), ({ accounts }) =>
        ClaudeSection({ html, accounts, registering: model }),
      ),
      shown(html, html.queries.agent, (token) => AgentSection({ html, token })),
    ),
});
