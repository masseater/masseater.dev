import { verbatim } from "@r_masseater/plover";
import {
  ApiKeyInput,
  Cluster,
  Code,
  CommandForm,
  Input,
  Link,
  Stack,
  Text,
  tones,
} from "@r_masseater/plover/ui";
import { Array as Arr, Option, Redacted, String as Str, pipe } from "effect";
import type { Router, View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { RegisterClaudeRoutine } from "#/credential/index.ts";
import { Row, RowList, Section, messages } from "#/ui/index.ts";

import { CredentialsMessage } from "./credentials-message.ts";
import type { CredentialsMessageValue } from "./credentials-message.ts";

/** @hime5 portal.credentials.claude-section.new-secret */
const NEW_SECRET = "https://github.com/masseater/masseater.dev/settings/secrets/actions/new";

/** @hime5 portal.credentials.claude-section.registering */
export type Registering = Readonly<{
  account: string;
  triggerId: string;
  token: Redacted.Redacted;
  failure: Option.Option<string>;
}>;

const secretOf = (account: string): string =>
  `CLAUDE_USAGE_${pipe(account, Str.replaceAll("-", "_"), Str.toUpperCase)}`;

const AccountRow = (
  html: Html.H<CredentialsMessageValue>,
  account: string,
): ReturnType<Html.H<CredentialsMessageValue>["li"]["attr"]> => {
  const name = verbatim(secretOf(account));
  const secret = Code(html.code).attr("translate", "no").children(name);
  const link = Link(html, { href: NEW_SECRET, tone: tones().primary });
  const action = Text(link, { size: "xs" }).children(messages.text("claudeUsageToken"));
  const line = Cluster(html.div, { gap: "md", align: "baseline", justify: "between" });
  return Row({
    html,
    lead: verbatim(account),
    children: [line.children(secret, action)],
  }).key(account);
};

const FailedNote = (
  html: Html.H<CredentialsMessageValue>,
  failure: Option.Option<string>,
): ReturnType<Html.H<CredentialsMessageValue>["p"]["attr"]> | null =>
  pipe(
    failure,
    Option.map((text) =>
      Text(html.p, { size: "sm", tone: tones().destructive })
        .attr("role", "alert")
        .children(verbatim(text)),
    ),
    Option.getOrNull,
  );

const RegisterForm = (
  html: Html.H<CredentialsMessageValue>,
  { account, triggerId, token, failure }: Registering,
): View.Content<CredentialsMessageValue, Router.Router | Router.Retry> =>
  CommandForm(html, {
    command: RegisterClaudeRoutine,
    submit: messages.text("claudeRegister"),
    dirty: pipe(token, Redacted.value, Str.isNonEmpty),
    onSubmit: () => CredentialsMessage.SubmittedRoutine(),
    children: [
      Input(html, {
        label: messages.text("claudeAccount"),
        autocomplete: "off",
        name: "account",
        value: account,
        required: true,
        onUpdate: (value) => CredentialsMessage.EditedAccount({ value }),
      }),
      Input(html, {
        label: messages.text("claudeTrigger"),
        autocomplete: "off",
        name: "trigger",
        value: triggerId,
        required: true,
        onUpdate: (value) => CredentialsMessage.EditedTrigger({ value }),
      }),
      ApiKeyInput(html, {
        label: messages.text("claudeToken"),
        apiKey: token,
        onChange: (edited) => CredentialsMessage.EditedToken({ token: edited }),
      }),
      FailedNote(html, failure),
    ],
  });

/** @stability experimental */
export const ClaudeSection = ({
  html,
  accounts,
  registering,
}: Readonly<{
  html: Html.H<CredentialsMessageValue>;
  accounts: readonly string[];
  registering: Registering;
}>): View.Content<CredentialsMessageValue, Router.Router | Router.Retry> => {
  const rows = pipe(
    accounts,
    Arr.map((account) => AccountRow(html, account)),
  );
  const list = RowList({ html, label: messages.text("claudeTitle") }).children(rows);
  return Stack(html.div.key("claude"), { gap: "md" }).children(
    Section({ html, title: messages.text("claudeTitle"), children: [list] }),
    RegisterForm(html, registering),
  );
};
