import { deleteAccessPolicy, listAccessPolicies } from "@distilled.cloud/cloudflare/zero-trust";
import { Array as Arr, Config, Console, Effect, Stream, pipe } from "effect";
import { Command } from "effect/cli";

import { cloudflare } from "#/cloudflare-layer.ts";
import { requestedNames } from "#/manage-repositories/index.ts";

/** @hime5 repositories.delete-access-policies-command.no-apps */
const NO_APPS = 0;

/** @hime5 repositories.delete-access-policies-command.policy */
type Policy = Readonly<{
  id?: string | null | undefined;
  name?: string | null | undefined;
  appCount?: number | null | undefined;
}>;

const isUnused = ({ appCount }: Policy): boolean => (appCount ?? NO_APPS) === NO_APPS;

const deleteOne = Effect.fn(function* deleteOne(accountId: string, policy: Policy) {
  if (!isUnused(policy)) {
    return yield* Console.log(`${String(policy.name)} is used by ${String(policy.appCount)} apps`);
  }
  yield* deleteAccessPolicy({ accountId, policyId: policy.id ?? "" });
  return yield* Console.log(`deleted ${String(policy.name)}`);
});

/** @hime5 repositories.delete-access-policies-command.delete-access-policies */
const deleteAccessPolicies = Effect.gen(function* deleteAccessPolicies() {
  const accountId = yield* Config.String("CLOUDFLARE_ACCOUNT_ID");
  const names = yield* requestedNames("POLICIES");
  const policies = yield* listAccessPolicies.items({ accountId }).pipe(Stream.runCollect);
  const requested = pipe(
    policies,
    Arr.filter(({ name }) => Arr.contains(names, name ?? "")),
  );
  yield* Effect.forEach(requested, (policy) => deleteOne(accountId, policy), {
    concurrency: 1,
    discard: true,
  });
});

/**
 * @hime5 repositories.delete-access-policies-command.command
 * @internal
 */
export const command = Command.make("delete-access-policies", {}, () => deleteAccessPolicies).pipe(
  Command.provide(cloudflare),
);
