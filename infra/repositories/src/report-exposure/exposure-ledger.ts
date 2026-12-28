import { ledgerSchema } from "@masseater.dev/exposure-protocol";
import type { reportSchema } from "@masseater.dev/exposure-protocol";
import {
  Array as Arr,
  Boolean as Bool,
  Clock,
  Duration,
  Effect,
  Option,
  Order,
  Record as Rec,
  Schema,
  pipe,
} from "effect";

import { queueRequest, readRow, swapRow } from "#/api/index.ts";
import type { QueuedEnv } from "#/api/index.ts";
import type { Claims } from "#/credential/index.ts";

type LedgerEntryValue = ReturnType<typeof ledgerSchema>["Type"]["entries"][number];

/** @hime5 repositories.exposure-ledger.ledger-key */
const LEDGER_KEY = "exposure_ledger";

/** @hime5 repositories.exposure-ledger.reported-key */
const REPORTED_KEY = "exposure_reported";

/** @hime5 repositories.exposure-ledger.member */
const MEMBER = "exposure-check";

/** @hime5 repositories.exposure-ledger.renotify-after */
const RENOTIFY_AFTER = Duration.toMillis(Duration.fromInputUnsafe("1 day"));

/** @hime5 repositories.exposure-ledger.max-findings */
const MAX_FINDINGS = 200;

/** @hime5 repositories.exposure-ledger.max-text-length */
const MAX_TEXT_LENGTH = 500;

/** @hime5 repositories.exposure-ledger.printable-line */
const PRINTABLE_LINE = /^[\p{L}\p{M}\p{N}\p{P}\p{S} ]+$/u;

/** @hime5 repositories.exposure-ledger.instruction-text */
const InstructionText = Schema.String.check(
  Schema.isMaxLength(MAX_TEXT_LENGTH),
  Schema.isPattern(PRINTABLE_LINE),
);

/** @hime5 repositories.exposure-ledger.bounded-report */
const BoundedReport = Schema.Struct({
  findings: Schema.Array(
    Schema.Struct({ fingerprint: InstructionText, line: InstructionText }),
  ).check(Schema.isMaxLength(MAX_FINDINGS)),
});

/** @hime5 repositories.exposure-ledger.reported */
const Reported = Schema.Record(Schema.String, Schema.Finite);

type Row<Codec extends Schema.Codec<unknown, string>> = Readonly<{
  env: QueuedEnv;
  name: string;
  codec: Codec;
  empty: Codec["Type"];
}>;

/** @hime5 repositories.exposure-ledger.notice */
export type Notice = Readonly<{
  env: QueuedEnv;
  claims: typeof Claims.Type;
  report: ReturnType<typeof reportSchema>["Type"];
}>;

/** @hime5 repositories.exposure-ledger.ledger-json */
export const LedgerJson = Schema.fromJsonString(ledgerSchema());
/** @hime5 repositories.exposure-ledger.report-json */
export const ReportJson = Schema.fromJsonString(BoundedReport);
/** @hime5 repositories.exposure-ledger.reported-json */
const ReportedJson = Schema.fromJsonString(Reported);

const stored = <Codec extends Schema.Codec<unknown, string>>({
  env,
  name,
  codec,
  empty,
}: Row<Codec>): Effect.Effect<Readonly<{ raw: Option.Option<string>; value: Codec["Type"] }>> =>
  readRow({ env, name }).pipe(
    Effect.flatMap((raw) =>
      Option.match(raw, {
        onNone: () => Effect.succeed({ raw, value: empty }),
        onSome: (text) =>
          Schema.decodeEffect(codec)(text).pipe(
            Effect.orDie,
            Effect.map((value) => ({ raw, value })),
          ),
      }),
    ),
  );

const replace = <Codec extends Schema.Codec<unknown, string>>(
  row: Row<Codec> & Readonly<{ update: (current: Codec["Type"]) => Codec["Type"] }>,
): Effect.Effect<Codec["Type"]> =>
  Effect.gen(function* replaceRow() {
    const current = yield* stored(row);
    const next = row.update(current.value);
    const value = yield* Schema.encodeEffect(row.codec)(next).pipe(Effect.orDie);
    const swapped = yield* swapRow({ env: row.env, name: row.name, expected: current.raw, value });
    return { swapped, next };
  }).pipe(
    Effect.repeat({ until: ({ swapped }) => swapped }),
    Effect.map(({ next }) => next),
  );

const entryKey = (entry: LedgerEntryValue): string => `${entry.kind}:${entry.key}`;

const merged = (
  current: readonly LedgerEntryValue[],
  observed: readonly LedgerEntryValue[],
): readonly LedgerEntryValue[] =>
  pipe(
    [...current, ...observed],
    Arr.dedupeWith((left, right) => entryKey(left) === entryKey(right)),
    Arr.sortWith(entryKey, Order.String),
  );

export const remember = ({
  env,
  observed,
}: Readonly<{
  env: QueuedEnv;
  observed: readonly LedgerEntryValue[];
}>): Effect.Effect<Response> =>
  replace({
    env,
    name: LEDGER_KEY,
    codec: LedgerJson,
    empty: { entries: [] },
    update: (current) => ({ entries: merged(current.entries, observed) }),
  }).pipe(Effect.map((ledger) => Response.json(ledger)));

const runUrl = (claims: typeof Claims.Type): string =>
  `https://github.com/${claims.repository}/actions/runs/${claims.run_id}`;

const message = ({ claims, report }: Notice): string =>
  Arr.join(
    [
      "masseater.dev の exposure ワークフローが、外から見えてはいけないものが見える状態を見つけた。",
      ...pipe(
        report.findings,
        Arr.map((found) => `- ${found.line}`),
      ),
      "原因を直し、持ち主にはプロジェクトチャットで一行で知らせる。誤検知なら tools/exposure-check の判定を直す。",
      `実行: ${runUrl(claims)}`,
    ],
    "\n",
  );

const isFresh =
  (reported: typeof Reported.Type, now: number) =>
  (fingerprint: string): boolean =>
    pipe(
      Rec.get(reported, fingerprint),
      Option.match({ onNone: () => true, onSome: (at) => now - at >= RENOTIFY_AFTER }),
    );

const keyOf = ({ run_id: run, run_attempt: attempt }: typeof Claims.Type): string =>
  `${run}-${attempt}`;

const send = (notice: Notice): Effect.Effect<void> =>
  queueRequest({
    env: notice.env,
    request: { as: MEMBER, text: message(notice), key: keyOf(notice.claims) },
  });

const stamped =
  (fingerprints: readonly string[], notified: boolean, now: number) =>
  (previous: typeof Reported.Type): typeof Reported.Type =>
    Rec.fromEntries(
      pipe(
        fingerprints,
        Arr.map((fingerprint) => [
          fingerprint,
          Bool.match(notified, {
            onFalse: () => Option.getOrElse(Rec.get(previous, fingerprint), () => now),
            onTrue: () => now,
          }),
        ]),
      ),
    );

export const notify = (notice: Notice): Effect.Effect<Response> =>
  Effect.gen(function* notifyClaude() {
    const now = yield* Clock.currentTimeMillis;
    const current = yield* stored({
      env: notice.env,
      name: REPORTED_KEY,
      codec: ReportedJson,
      empty: {},
    });
    const fingerprints = pipe(
      notice.report.findings,
      Arr.map((found) => found.fingerprint),
    );
    const notified = pipe(fingerprints, Arr.some(isFresh(current.value, now)));
    yield* Effect.when(send(notice), Effect.succeed(notified));
    yield* replace({
      env: notice.env,
      name: REPORTED_KEY,
      codec: ReportedJson,
      empty: {},
      update: stamped(fingerprints, notified, now),
    });
    yield* Effect.logInfo("exposure.reported").pipe(
      Effect.annotateLogs({ findings: fingerprints.length, notified }),
    );
    return Response.json({ notified });
  });
