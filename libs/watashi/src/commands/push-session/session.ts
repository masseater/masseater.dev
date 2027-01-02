import type { CONVERSATION_KINDS } from "@masseater.dev/watashi-protocol";
import { Array as Arr, Effect } from "effect";

import type { Settings } from "#/config/index.ts";
import type { Services } from "#/services.ts";

import { secretDetector } from "./detector.ts";
import type { Detector } from "./detector.ts";
import { pushFile } from "./push.ts";
import type { PushError, PushResult } from "./push.ts";
import { transcriptFiles } from "./transcript.ts";

type ConversationKind = (typeof CONVERSATION_KINDS)[number];

/**
 * @hime5 watashi.session.push-request
 * @internal
 */
export type PushRequest = Readonly<{
  kind: ConversationKind;
  session: string;
  transcript: string;
  cwd: string;
}>;

/** @hime5 watashi.session.no-progress */
const NO_PROGRESS = 0;

/** @internal */
export const pushSession = (
  current: Settings,
): ((request: PushRequest) => Effect.Effect<readonly PushResult[], PushError, Services>) =>
  Effect.fn(function* pushTranscripts(request: PushRequest) {
    const detect: Detector = yield* secretDetector;
    const files = yield* transcriptFiles({ file: request.session, path: request.transcript });
    const target = {
      kind: request.kind,
      session: request.session,
      cwd: request.cwd,
      source: current.source,
      remoteSession: current.remoteSession,
    };
    return yield* Effect.forEach(
      files,
      (file) =>
        pushFile({
          target: { ...target, file: file.file, path: file.path },
          detect,
          home: current.home,
        }),
      { concurrency: 1 },
    );
  }, Effect.scoped);

/** @internal */
export const summaryOf = (results: readonly PushResult[]): string => {
  const total = Arr.reduce(
    results,
    { chunks: NO_PROGRESS, bytes: NO_PROGRESS, redactions: NO_PROGRESS },
    (sum, result) => ({
      chunks: sum.chunks + result.chunks,
      bytes: sum.bytes + result.bytes,
      redactions: sum.redactions + result.redactions,
    }),
  );
  return `${String(results.length)} files, ${String(total.chunks)} chunks, ${String(total.bytes)} bytes, ${String(total.redactions)} redactions`;
};
