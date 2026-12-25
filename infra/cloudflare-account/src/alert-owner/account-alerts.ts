import { Alerting, CloudflareEnvironment } from "@alchemy.run/cloudflare";
import type { NotificationPolicyProps } from "@alchemy.run/cloudflare/Alerting";
import { listPolicies } from "@distilled.cloud/cloudflare/alerting";
import { RemovalPolicy } from "alchemy";
import { adopt } from "alchemy/AdoptPolicy";
import { Array as Arr, Effect, Schema, pipe } from "effect";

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
    props: {
      alertType: BUDGET_ALERT,
      description: "Automatically created by Cloudflare for PayGo budget monitoring (FINUB-1841).",
      filters: { totalSpendDollars: ["10", "20", "50", "100"] },
    },
  },
  {
    id: "ExpiringServiceToken",
    suffix: "expiring-service-token",
    props: { alertType: "expiring_service_token_alert" },
  },
  {
    id: "LeakedServiceToken",
    suffix: "leaked-service-token",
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
  const declare = Effect.fn(function* declare({ id, suffix, props }: Alert) {
    const policy = {
      ...props,
      name: `${appName}-${suffix}`,
      enabled: true,
      mechanisms: { email: [...email] },
    };
    yield* Alerting.NotificationPolicy(id, policy).pipe(adopt(true), RemovalPolicy.retain());
  });
  return yield* Effect.forEach(ALERTS, declare, { concurrency: 1, discard: true });
});
