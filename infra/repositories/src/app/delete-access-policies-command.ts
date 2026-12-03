import { deleteAccessPolicy, listAccessPolicies } from "@distilled.cloud/cloudflare/zero-trust";
import { runMainWith } from "@r_masseater/masseater-utils/node-main";
import { Array as Arr, Config, Console, Effect, Stream, pipe } from "effect";

import { requestedNames } from "#/features/manage-repositories/index.ts";
import { cloudflare } from "#/shared/lib/cloudflare-layer.ts";

const NO_APPS = 0;

type Policy = Readonly<{
  id?: string | null | undefined;
  name?: string | null | undefined;
  appCount?: number | null | undefined;
}>;

const isUnused = ({ appCount }: Policy): boolean => (appCount ?? NO_APPS) === NO_APPS;

const deleteOne = Effect.fn("deleteOne")(function* deleteOne(accountId: string, policy: Policy) {
  if (!isUnused(policy)) {
    return yield* Console.log(`${String(policy.name)} is used by ${String(policy.appCount)} apps`);
  }
  yield* deleteAccessPolicy({ accountId, policyId: policy.id ?? "" });
  return yield* Console.log(`deleted ${String(policy.name)}`);
});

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

export const runDeleteAccessPolicies = (): void => {
  runMainWith({ serviceName: "delete-access-policies", services: cloudflare })(
    deleteAccessPolicies,
  );
};
