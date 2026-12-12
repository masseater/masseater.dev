import { Config, Effect } from "effect";
import type { Redacted } from "effect";

/** @hime5 work-metrics.credentials.cloudflare-credentials */
export type CloudflareCredentials = Readonly<{
  account: string;
  bearer: Redacted.Redacted;
}>;

/** @hime5 work-metrics.credentials.account */
export const cloudflareAccount = Config.String("CLOUDFLARE_ACCOUNT_ID").pipe(
  Config.orElse(() => Config.String("CF_PERSONAL_ACCOUNT_ID")),
);

/** @hime5 work-metrics.credentials.token */
export const cloudflareToken = Config.Redacted("CLOUDFLARE_API_TOKEN").pipe(
  Config.orElse(() => Config.Redacted("CF_PERSONAL_API_TOKEN")),
);

export const readCloudflareCredentials = Effect.fn("cloudflareUsage.credentials")(
  function* readCloudflareCredentials(): Effect.fn.Return<
    CloudflareCredentials,
    Config.ConfigError
  > {
    const account = yield* cloudflareAccount;
    const bearer = yield* cloudflareToken;
    return { account, bearer };
  },
);
