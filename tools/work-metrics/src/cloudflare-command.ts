import { Array as Arr, DateTime, Effect, Schema, pipe } from "effect";
import { Command } from "effect/cli";

import { meterGroups, usageOf, usageSummary } from "#/measure-cloudflare-usage/index.ts";
import { writeReport } from "#/output.ts";

import { daysFlag, outFlag } from "./flags.ts";

/** @hime5 work-metrics.cloudflare-command.share */
const Share = Schema.Struct({
  resource: Schema.String,
  amount: Schema.Finite,
  percent: Schema.Finite,
});

/** @hime5 work-metrics.cloudflare-command.usage */
const Usage = Schema.Struct({
  meter: Schema.String,
  total: Schema.Finite,
  resources: Schema.Array(Share),
});

const runCloudflare = Effect.fn("command.cloudflare")(function* runCloudflare({
  days,
  out,
}: Readonly<{ days: number; out: string }>) {
  const now = yield* DateTime.now;
  const window = {
    since: now.pipe(DateTime.subtract({ days }), DateTime.formatIsoDateUtc),
    until: DateTime.formatIsoDateUtc(now),
  };
  const meters = yield* meterGroups(window);
  const usages = pipe(
    meters,
    Arr.map(({ meter, groups }) => usageOf(meter)(groups)),
  );
  yield* writeReport({
    out,
    name: "cloudflare",
    codec: Schema.Array(Usage),
    value: usages,
    summary: `## Cloudflare usage per resource, ${window.since} to ${window.until}\n\n${usageSummary(usages)}\n`,
  });
});

/**
 * @hime5 work-metrics.cloudflare-command.cloudflare-command
 * @internal
 */
export const cloudflareCommand = Command.make(
  "cloudflare",
  { days: daysFlag, out: outFlag },
  runCloudflare,
);
