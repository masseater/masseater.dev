import { Alerting, CloudflareEnvironment } from "@alchemy.run/cloudflare";
import { listPolicies } from "@distilled.cloud/cloudflare/alerting";
import { RemovalPolicy } from "alchemy";
import { adopt } from "alchemy/AdoptPolicy";
import { Array as Arr, Effect, Schema, pipe } from "effect";

/** @hime5 cloudflare-account.account-alerts.budget-alert */
const BUDGET_ALERT = "billing_budget_alert";

/** @hime5 cloudflare-account.account-alerts.logpush-disabled */
const LOGPUSH_DISABLED = "failing_logpush_job_disabled_alert";

/** @hime5 cloudflare-account.account-alerts.budget-dollars */
const BUDGET_DOLLARS = ["10", "20", "50", "100"];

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

/** @internal */
export const accountAlerts = Effect.fn(function* accountAlerts(appName: string) {
  const { accountId } = yield* yield* CloudflareEnvironment;
  const policies = yield* listPolicies({ accountId }).pipe(Effect.orDie);
  const email = budgetEmails(policies.result);
  if (Arr.isReadonlyArrayEmpty(email)) {
    return yield* Effect.die(
      new Error(`no ${BUDGET_ALERT} email destination to send the account's alerts to`),
    );
  }
  const mechanisms = { email };
  yield* Alerting.NotificationPolicy("Budget", {
    name: "Default budget alert (auto-created)",
    alertType: BUDGET_ALERT,
    description: "Automatically created by Cloudflare for PayGo budget monitoring (FINUB-1841).",
    filters: { totalSpendDollars: BUDGET_DOLLARS },
    mechanisms,
  }).pipe(adopt(true), RemovalPolicy.retain());
  yield* Alerting.NotificationPolicy("ExpiringServiceToken", {
    name: "Expiring Service Token Alert",
    alertType: "expiring_service_token_alert",
    mechanisms,
  }).pipe(adopt(true), RemovalPolicy.retain());
  yield* Alerting.NotificationPolicy("LeakedServiceToken", {
    name: "Leaked Service Token Alert",
    alertType: "leaked_service_token_alert",
    mechanisms,
  }).pipe(adopt(true), RemovalPolicy.retain());
  return yield* Alerting.NotificationPolicy("LogArchiveDisabled", {
    name: `${appName}-log-archive-disabled`,
    alertType: LOGPUSH_DISABLED,
    description: "A Logpush job that archives Worker logs to R2 was disabled after failing",
    mechanisms,
  });
});
