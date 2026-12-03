import { Access } from "@alchemy.run/cloudflare";
import { RemovalPolicy } from "alchemy";
import { adopt } from "alchemy/AdoptPolicy";
import { Config, Effect, Redacted } from "effect";

const TEAM = "masseater";

export const ownerIdentity = Effect.fn("ownerIdentity")(function* ownerIdentity(appName: string) {
  const { email, clientId, clientSecret } = yield* Effect.all(
    {
      email: Config.Redacted("OWNER_EMAIL"),
      clientId: Config.Redacted("GOOGLE_OAUTH_CLIENT_ID"),
      clientSecret: Config.Redacted("GOOGLE_OAUTH_CLIENT_SECRET"),
    },
    { concurrency: 1 },
  );
  yield* Access.Organization("ZeroTrust", {
    authDomain: `${TEAM}.cloudflareaccess.com`,
    name: TEAM,
  }).pipe(adopt(true), RemovalPolicy.protect());
  yield* Access.IdentityProvider("Google", {
    name: `${appName}-google`,
    type: "google",
    config: { clientId: Redacted.value(clientId), clientSecret },
  }).pipe(adopt(true), RemovalPolicy.protect());
  yield* Access.Policy("OwnerPolicy", {
    name: `${appName}-owner`,
    decision: "allow",
    include: [{ email: Redacted.value(email) }],
  }).pipe(adopt(true), RemovalPolicy.protect());
});
