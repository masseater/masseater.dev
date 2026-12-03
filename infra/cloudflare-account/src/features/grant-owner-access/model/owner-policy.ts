import { Access } from "@alchemy.run/cloudflare";
import { RemovalPolicy } from "alchemy";
import { adopt } from "alchemy/AdoptPolicy";
import { Config, Effect, Redacted } from "effect";

export const ownerPolicy = Effect.fn("ownerPolicy")(function* ownerPolicy(appName: string) {
  const email = yield* Config.Redacted("OWNER_EMAIL");
  return yield* Access.Policy("OwnerPolicy", {
    name: `${appName}-owner`,
    decision: "allow",
    include: [{ email: Redacted.value(email) }],
  }).pipe(adopt(true), RemovalPolicy.protect());
});
