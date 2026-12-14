import { verbatim } from "@masseater.dev/plover";

import { displayLabel } from "#/benchmark/display-label.ts";
import { decimal, percent, percentSign, usd, withInterval } from "#/benchmark/format.ts";
import { METRIC_NAMES } from "#/benchmark/metric-names.ts";
import type { Detail, DetailRow } from "#/benchmark/plot/index.ts";
import type { TaskEntry } from "#/benchmark/ranking.ts";
import type { ModelResult } from "#/benchmark/summary.ts";
import { messages } from "#/config/index.ts";

const identityRows = (model: Readonly<ModelResult>): readonly DetailRow[] => [
  { name: verbatim("provider"), value: verbatim(model.provider) },
  { name: verbatim("id"), value: verbatim(model.model) },
];

const calibrationRows = ({ result }: TaskEntry): readonly DetailRow[] => {
  if (result.test.calibration.status === "unavailable") {
    return [];
  }
  return [
    { name: verbatim("ECE"), value: decimal(result.test.calibration.ece) },
    { name: verbatim("Brier"), value: decimal(result.test.calibration.brier) },
  ];
};

const pairRows = ({ result }: TaskEntry): readonly DetailRow[] => {
  if (result.test.pairs.status === "unavailable") {
    return [];
  }
  return [
    {
      name: messages.text("pairAccuracy"),
      value: withInterval({
        value: result.test.pairs.accuracy,
        interval: result.test.pairs.interval,
      }),
    },
  ];
};

const scoreRows = (entry: TaskEntry): readonly DetailRow[] => {
  const { test } = entry.result;
  if (entry.result.support === "unsupported") {
    return [{ name: verbatim("skill"), value: messages.text("unsupported") }];
  }
  return [
    {
      name: messages.text("skillInterval"),
      value: withInterval({ value: test.skill, interval: test.skillInterval }),
    },
    { name: verbatim(METRIC_NAMES[entry.result.metric]), value: percent(test.raw) },
    { name: messages.text("accuracy"), value: percent(test.accuracy) },
    ...pairRows(entry),
    { name: verbatim("coverage"), value: percentSign(test.coverage) },
    ...calibrationRows(entry),
    {
      name: verbatim("p50 / p95 ms"),
      value: messages.text("latencies", { p50: entry.result.p50Ms, p95: entry.result.p95Ms }),
    },
    { name: messages.text("taskCost"), value: usd(entry.result.costUsd) },
  ];
};

/** @stability experimental */
export const taskDetail = (entry: TaskEntry): Detail => ({
  title: verbatim(`${entry.mark} ${displayLabel(entry)}`),
  rows: [...identityRows(entry.model), ...scoreRows(entry)],
});

/** @stability experimental */
export const indexDetail = (model: Readonly<ModelResult>): Detail => ({
  title: verbatim(model.label),
  rows: [
    ...identityRows(model),
    { name: messages.text("index"), value: percent(model.index) },
    { name: messages.text("totalCost"), value: usd(model.costUsd) },
  ],
});
