import { mask, setEnv } from "@r_masseater/node-repo/github-workflow";
import { runMain } from "@r_masseater/node-repo/node-main";
import { Console, Effect, Option } from "effect";

import { brokerIdToken, issued } from "#/credential/index.ts";

/** @hime5 repositories.atproto-password-command.not-yet */
const NOT_YET =
  "::notice::No AT Protocol app password yet: POST it to https://credentials.masseater.dev/atproto/app-password";

/** @hime5 repositories.atproto-password-command.broker-atproto-password */
const brokerAtprotoPassword = Effect.gen(function* brokerAtprotoPassword() {
  const oidc = yield* brokerIdToken;
  yield* mask(oidc);
  const password = yield* issued({ only: "atproto", field: "atpAppPassword", oidc });
  yield* Option.match(password, {
    onNone: () => Console.log(NOT_YET),
    onSome: (value) => mask(value).pipe(Effect.andThen(setEnv({ ATP_APP_PASSWORD: value }))),
  });
});

export const runAtprotoPassword = (): void => {
  runMain("broker-atproto-password")(brokerAtprotoPassword);
};
