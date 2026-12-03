import { Access } from "@alchemy.run/cloudflare";
import { RemovalPolicy } from "alchemy";
import { adopt } from "alchemy/AdoptPolicy";
import { Config, Effect, Redacted } from "effect";

const TEAM = "masseater";

export const ownerIdentity = Effect.fn("ownerIdentity")(function* ownerIdentity(appName: string) {
  const email = yield* Config.Redacted("OWNER_EMAIL");
  yield* Access.Organization("ZeroTrust", {
    authDomain: `${TEAM}.cloudflareaccess.com`,
    name: TEAM,
  }).pipe(adopt(true), RemovalPolicy.protect());
  yield* Access.Policy("OwnerPolicy", {
    name: `${appName}-owner`,
    decision: "allow",
    include: [{ email: Redacted.value(email) }],
  }).pipe(adopt(true), RemovalPolicy.protect());
});
