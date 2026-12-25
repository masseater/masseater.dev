import { Alerting, CloudflareEnvironment } from "@alchemy.run/cloudflare";
import type { NotificationPolicyProps } from "@alchemy.run/cloudflare/Alerting";
import { listPolicies, updatePolicy } from "@distilled.cloud/cloudflare/alerting";
import { RemovalPolicy } from "alchemy";
import { adopt } from "alchemy/AdoptPolicy";
import { Array as Arr, Effect, Option, Schema, pipe } from "effect";

/** @hime5 cloudflare-account.account-alerts.budget-alert */
const BUDGET_ALERT = "billing_budget_alert";

/** @hime5 cloudflare-account.account-alerts.email-destination */
const EmailDestination = Schema.Struct({ id: Schema.String });

/** @hime5 cloudflare-account.account-alerts.budget-policy */
const BudgetPolicy = Schema.Struct({
  alertType: Schema.Literal(BUDGET_ALERT),
  mechanisms: Schema.Struct({ email: Schema.Array(EmailDestination) }),
});

const decodeBudgetPolicy = Schema.decodeUnknownOption(BudgetPolicy);

const budgetEmails = (policies: readonly unknown[]): readonly (typeof EmailDestination.Type)[] =>
  pipe(
    policies,
    Arr.map((policy) => decodeBudgetPolicy(policy)),
    Arr.getSomes,
    Arr.flatMap(({ mechanisms }) => mechanisms.email),
    Arr.dedupeWith((left, right) => left.id === right.id),
  );

/** @hime5 cloudflare-account.account-alerts.alert */
type Alert = Readonly<{
  id: string;
  suffix: string;
  renamedFrom?: string;
  props: Pick<NotificationPolicyProps, "alertType" | "description" | "filters">;
}>;

/** @hime5 cloudflare-account.account-alerts.alerts */
const ALERTS: readonly Alert[] = [
  {
    id: "LogArchiveDisabled",
    suffix: "log-archive-disabled",
    props: {
      alertType: "failing_logpush_job_disabled_alert",
      description: "A Logpush job that archives Worker logs to R2 was disabled after failing",
    },
  },
  {
    id: "Budget",
    suffix: "budget",
    renamedFrom: "Default budget alert (auto-created)",
    props: {
      alertType: BUDGET_ALERT,
      description: "Automatically created by Cloudflare for PayGo budget monitoring (FINUB-1841).",
      filters: { totalSpendDollars: ["10", "20", "50", "100"] },
    },
  },
  {
    id: "ExpiringServiceToken",
    suffix: "expiring-service-token",
    renamedFrom: "Expiring Service Token Alert",
    props: { alertType: "expiring_service_token_alert" },
  },
  {
    id: "LeakedServiceToken",
    suffix: "leaked-service-token",
    renamedFrom: "Leaked Service Token Alert",
    props: { alertType: "leaked_service_token_alert" },
  },
];

/** @internal */
export const accountAlerts = Effect.fn(function* accountAlerts(appName: string) {
  const { accountId } = yield* yield* CloudflareEnvironment;
  const { result: policies } = yield* listPolicies({ accountId }).pipe(Effect.orDie);
  const email = budgetEmails(policies);
  if (Arr.isReadonlyArrayEmpty(email)) {
    return yield* Effect.die(
      new Error(`no ${BUDGET_ALERT} email destination to send the account's alerts to`),
    );
  }
  const declare = Effect.fn(function* declare({ id, suffix, renamedFrom, props }: Alert) {
    const policy = {
      ...props,
      name: `${appName}-${suffix}`,
      enabled: true,
      mechanisms: { email: [...email] },
    };
    const old = pipe(
      Option.fromNullishOr(renamedFrom),
      Option.flatMap((oldName) => Arr.findFirst(policies, ({ name }) => name === oldName)),
      Option.flatMap(({ id: policyId }) => Option.fromNullishOr(policyId)),
    );
    yield* Option.match(old, {
      onNone: () => Effect.void,
      onSome: (policyId) =>
        updatePolicy({ accountId, policyId, ...policy }).pipe(Effect.orDie, Effect.asVoid),
    });
    yield* Alerting.NotificationPolicy(id, policy).pipe(adopt(true), RemovalPolicy.retain());
  });
  return yield* Effect.forEach(ALERTS, declare, { concurrency: 1, discard: true });
});
