import {
  Array as Arr,
  Boolean as Bool,
  Clock,
  Duration,
  Effect,
  Option,
  Record as Rec,
  pipe,
} from "effect";

import type { Claims } from "#/entities/credential/index.ts";
import { workflowFile } from "#/entities/credential/index.ts";
import { readLanded } from "#/entities/landed-pull/index.ts";
import type { LandedPull } from "#/entities/landed-pull/index.ts";
import { queueRequest, readRow, swapRow } from "#/shared/api/index.ts";
import type { QueuedEnv } from "#/shared/api/index.ts";

export type Report = Readonly<{
  runUrl: string;
  repository: string;
  landed: readonly LandedPull[];
}>;

export type Kind = Readonly<{
  sender: string;
  row: string;
  quietFor: number;
  lines: (report: Report) => readonly string[];
}>;

const landedLines = (landed: readonly LandedPull[]): readonly string[] =>
  Arr.match(landed, {
    onEmpty: () => [],
    onNonEmpty: (entries) => [
      "直前にキューがまとめて main に入れた PR。赤の原因はこの中にある可能性が高いので、コミットを二分して失敗させた 1 件を特定し、その 1 件だけを直す。",
      ...pipe(
        entries,
        Arr.map(({ number, title, sha }) => `- #${String(number)} ${title} (${sha})`),
      ),
    ],
  });

const WAKE_KINDS: Readonly<Record<string, Kind>> = {
  "verify.yml": {
    sender: "main-red",
    row: "red_main_woken",
    quietFor: Duration.toMillis(Duration.fromInputUnsafe("30 minutes")),
    lines: ({ runUrl, repository, landed }) => [
      `${repository} の main の verify が失敗した。`,
      "repo-conventions スキルの fix-red-main ユースケースに従って、緑に戻るまで進める。",
      `失敗した実行: ${runUrl}`,
      ...landedLines(landed),
    ],
  },
  "publish.yml": {
    sender: "publish-red",
    row: "publish_red_woken",
    quietFor: Duration.toMillis(Duration.fromInputUnsafe("1 hour")),
    lines: ({ runUrl, repository }) => [
      `${repository} の publish が失敗した。`,
      "失敗したジョブのログから根本原因を突き止めて直し、公開が通るまで進める。再試行を足すだけの対処はしない。",
      `失敗した実行: ${runUrl}`,
    ],
  },
  "daily.yml": {
    sender: "daily-red",
    row: "daily_red_woken",
    quietFor: Duration.toMillis(Duration.fromInputUnsafe("12 hours")),
    lines: ({ runUrl, repository }) => [
      `${repository} の daily が失敗した。`,
      "失敗したジョブのログから根本原因を突き止めて直す。再試行を足すだけの対処はしない。",
      `失敗した実行: ${runUrl}`,
    ],
  },
};

export const kindOf = (claims: typeof Claims.Type): Option.Option<Kind> =>
  pipe(
    workflowFile(claims),
    Option.flatMap((file) => Rec.get(WAKE_KINDS, file)),
  );

export type Wake = Readonly<{ env: QueuedEnv; claims: typeof Claims.Type; kind: Kind }>;

const runUrl = (claims: typeof Claims.Type): string =>
  `https://github.com/${claims.repository}/actions/runs/${claims.run_id}`;

const message = (kind: Kind, claims: typeof Claims.Type, landed: readonly LandedPull[]): string =>
  Arr.join(kind.lines({ runUrl: runUrl(claims), repository: claims.repository, landed }), "\n");

const isQuiet = (previous: Option.Option<string>, now: number, quietFor: number): boolean =>
  Option.match(previous, {
    onNone: () => false,
    onSome: (woken) => now - Number(woken) < quietFor,
  });

export const wake = ({ env, claims, kind }: Wake): Effect.Effect<Response> =>
  Effect.gen(function* wakeClaude() {
    const name = `${kind.row}:${claims.repository_id}`;
    const now = yield* Clock.currentTimeMillis;
    const previous = yield* readRow({ env, name });
    const claimed = yield* Bool.match(isQuiet(previous, now, kind.quietFor), {
      onTrue: () => Effect.succeed(false),
      onFalse: () => swapRow({ env, name, expected: previous, value: String(now) }),
    });
    const landed = yield* readLanded({ env, repositoryId: claims.repository_id });
    yield* Effect.when(
      queueRequest({
        env,
        request: { text: message(kind, claims, landed), sender: kind.sender },
      }),
      Effect.succeed(claimed),
    );
    yield* Effect.logInfo("red_main.woken").pipe(
      Effect.annotateLogs({
        repository: claims.repository,
        sender: kind.sender,
        woken: claimed,
      }),
    );
    return Response.json({ woken: claimed });
  });
