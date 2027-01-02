import {
  overwriteHints,
  readOnlyHints,
  writeHints,
  one,
  registeredTool,
  toolSchemaOf,
} from "@masseater.dev/mcp-tool-call";
import type { McpServer } from "@modelcontextprotocol/server";
import { Effect, Match, Option, pipe } from "effect";

import { tool } from "#/api/index.server.ts";
import type { ToolRun } from "#/api/index.server.ts";
import { monthEnd } from "#/calendar.ts";
import {
  deleteRule,
  recordBalance,
  setCategory,
  setRule,
  upsertAccount,
} from "#/ledger/index.server.ts";
import type { Failure, Services } from "#/ledger/index.server.ts";
import {
  MoneyImportInput,
  MoneyImportOutput,
  MoneyReadInput,
  MoneyReportInput,
  MoneyReportOutput,
  MoneySettingsInput,
  MoneySettingsOutput,
} from "#/ledger/index.ts";
import type { MoneyRead, MoneyReport, MoneySettings } from "#/ledger/index.ts";

import { settings } from "./configure-categories/index.server.ts";
import { importCsv } from "./import-statements/index.server.ts";
import {
  balanceSheetReport,
  flowReport,
  listTransactions,
  monthlyReport,
} from "./report-money/index.server.ts";

type Run<Input> = (input: Input) => Effect.Effect<unknown, Failure, Services>;

const read: Run<MoneyRead> = Match.type<MoneyRead>().pipe(
  Match.discriminatorsExhaustive("view")({
    settings: () => settings,
    transactions: listTransactions,
    flow: flowReport,
    monthly: monthlyReport,
    balance_sheet: ({ asOf }) => balanceSheetReport(asOf),
  }),
);

const saved =
  (op: string): ((value: unknown) => Readonly<{ op: string; saved: unknown }>) =>
  (value) => ({ op, saved: value });

const settingsOf: Run<MoneySettings> = Match.type<MoneySettings>().pipe(
  Match.discriminatorsExhaustive("op")({
    account: ({ op, id, name, class: kind }) =>
      pipe(upsertAccount({ id, name, class: kind }), Effect.map(saved(op))),
    balance: ({ op, account, date, balance }) =>
      pipe(recordBalance({ accountId: account, date, balance }), Effect.map(saved(op))),
    category: ({ op, transactionId, category, label }) =>
      pipe(
        setCategory({ transactionId, category, label: Option.fromUndefinedOr(label) }),
        Effect.map(saved(op)),
      ),
    rule: ({ op, pattern, category, label }) =>
      pipe(
        setRule({ pattern, category, label: Option.fromUndefinedOr(label) }),
        Effect.map(saved(op)),
      ),
    delete_rule: ({ op, pattern }) => pipe(deleteRule(pattern), Effect.map(saved(op))),
  }),
);

/**
 * @hime5 watashi-mcp.money-tools.server.money-read
 * @internal
 */
export const MONEY_READ = tool({
  name: "money_read",
  description: "Read the owner's household ledger.",
  input: MoneyReadInput,
  annotations: readOnlyHints(),
  run: read,
  count: one,
});

const lastMonth = ({ from, to }: MoneyReport): string =>
  pipe(
    Option.fromUndefinedOr(to),
    Option.getOrElse(() => from),
  );

const reportOf: Run<MoneyReport> = (input) => {
  const period = { from: input.from, to: lastMonth(input) };
  return Match.value(input.view).pipe(
    Match.when("monthly", (view) =>
      pipe(
        monthlyReport(period),
        Effect.map((months) => ({ view, months })),
      ),
    ),
    Match.when("flow", (view) =>
      pipe(
        flowReport(period),
        Effect.map((flow) => ({ view, flow })),
      ),
    ),
    Match.when("balance_sheet", (view) =>
      pipe(
        balanceSheetReport(monthEnd(period.to)),
        Effect.map((balanceSheet) => ({ view, balanceSheet })),
      ),
    ),
    Match.exhaustive,
  );
};

const registerReport = (runTool: ToolRun<Services>): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "money_report",
      description: "Report the owner's income, spending and balances over months.",
      inputSchema: toolSchemaOf(MoneyReportInput),
      outputSchema: toolSchemaOf(MoneyReportOutput),
      annotations: readOnlyHints(),
    },
    (input) => reportOf(input).pipe(runTool({ count: one })),
  );

const registerImport = (runTool: ToolRun<Services>): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "money_import",
      description: "Import a bank or card statement CSV into the owner's household ledger.",
      inputSchema: toolSchemaOf(MoneyImportInput),
      outputSchema: toolSchemaOf(MoneyImportOutput),
      annotations: writeHints(),
    },
    (input) => importCsv(input).pipe(runTool({ count: one })),
  );

const registerSettings = (runTool: ToolRun<Services>): ((server: McpServer) => McpServer) =>
  registeredTool(
    {
      name: "money_settings",
      description: "Change ledger accounts, balances, categories or category rules.",
      inputSchema: toolSchemaOf(MoneySettingsInput),
      outputSchema: toolSchemaOf(MoneySettingsOutput),
      annotations: overwriteHints(),
    },
    (input) => settingsOf(input).pipe(runTool({ count: one })),
  );

/** @internal */
export const registerMoneyTools =
  (runTool: ToolRun<Services>) =>
  (server: McpServer): McpServer =>
    pipe(server, registerReport(runTool), registerImport(runTool), registerSettings(runTool));
