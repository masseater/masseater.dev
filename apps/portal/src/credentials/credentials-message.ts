import { Schema } from "effect";
import { Command, UiSchema } from "effect/ui";

import { RegisterClaudeRoutine } from "#/credential/index.ts";

/**
 * @hime5 portal.credentials.credentials-message.credentials-message
 * @stability experimental
 */
export const CredentialsMessage = UiSchema.TaggedEnum({
  EditedAccount: { value: Schema.String },
  EditedTrigger: { value: Schema.String },
  EditedToken: { token: Schema.Redacted(Schema.String) },
  SubmittedRoutine: {},
  AnsweredRegister: { registered: Schema.Boolean },
  FailedRegister: { text: Schema.String },
});

export type CredentialsMessageValue = typeof CredentialsMessage.Type;

/** @hime5 portal.credentials.credentials-message.routine */
type Routine = Parameters<typeof RegisterClaudeRoutine.make>[0];

/** @stability experimental */
export const registerRoutine = ({
  account,
  triggerId,
  token,
}: Routine): Command.Issued<
  CredentialsMessageValue,
  RegisterClaudeRoutine,
  Command.Result<typeof RegisterClaudeRoutine>,
  "Effect",
  Command.Failure<typeof RegisterClaudeRoutine>
> =>
  RegisterClaudeRoutine.make({ account, triggerId, token }).pipe(
    Command.match({
      onSuccess: (registered) => CredentialsMessage.AnsweredRegister({ registered }),
      onFailure: ({ text }) => CredentialsMessage.FailedRegister({ text }),
    }),
  );
