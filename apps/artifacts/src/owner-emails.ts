import { CloudflareEnvironment } from "@alchemy.run/cloudflare";
import { listAccessPolicies } from "@distilled.cloud/cloudflare/zero-trust";
import { Array as Arr, Effect, Option, Predicate, Stream, pipe } from "effect";

/** @hime5 artifacts.owner-emails.owner-policy-name */
const OWNER_POLICY_NAME = "masseater-dev-owner";

const emailOf = (rule: unknown): Option.Option<string> =>
  pipe(
    Option.liftPredicate(rule, Predicate.hasProperty("email")),
    Option.map(({ email }) => email),
    Option.filter(Predicate.hasProperty("email")),
    Option.map(({ email }) => email),
    Option.filter(Predicate.isString),
  );

/**
 * @hime5 artifacts.owner-emails.owner-emails
 * @internal
 */
export const ownerEmails = Effect.gen(function* ownerEmails() {
  const { accountId } = yield* yield* CloudflareEnvironment;
  const policies = yield* Stream.runCollect(listAccessPolicies.items({ accountId }));
  const emails = pipe(
    policies,
    Arr.filter(({ name }) => name === OWNER_POLICY_NAME),
    Arr.flatMap(({ include }) => include ?? []),
    Arr.flatMap((rule) => Option.toArray(emailOf(rule))),
  );
  return yield* Effect.fromOption(Option.liftPredicate(emails, Arr.isArrayNonEmpty));
}).pipe(Effect.orDie);
