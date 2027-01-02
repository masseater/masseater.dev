import { Array as Arr, Effect, String as Str, pipe } from "effect";

import { WatashiFailed, REASON } from "#/errors.ts";

import type { Detector, Finding } from "./detector.ts";
import { joinLines, parseLines, redactedLine, scanView } from "./json-lines.ts";
import type { Line, View } from "./json-lines.ts";
import { applyTargets } from "./replace.ts";
import type { Target, Targets } from "./replace.ts";

/**
 * @hime5 watashi.mask.masked
 * @internal
 */
export type Masked = Readonly<{ text: string; redactions: number }>;

/** @hime5 watashi.mask.pass */
type Pass = Readonly<{ lines: readonly Line[]; redactions: number; done: boolean }>;

/** @hime5 watashi.mask.max-passes */
const MAX_PASSES = 3;

/** @hime5 watashi.mask.no-redactions */
const NO_REDACTIONS = 0;

/** @hime5 watashi.mask.no-findings */
const NO_FINDINGS = 0;

/** @hime5 watashi.mask.opening-round */
const OPENING_ROUND = 0;

/** @hime5 watashi.mask.line-base */
const LINE_BASE = 1;

/** @hime5 watashi.mask.sole-line */
const SOLE_LINE = 1;

/** @hime5 watashi.mask.column-base */
const COLUMN_BASE = 1;

/** @hime5 watashi.mask.round-step */
const ROUND_STEP = 1;

/** @hime5 watashi.mask.encoder */
const encoder = new TextEncoder();

const isAscii = (text: string): boolean => encoder.encode(text).length === text.length;

const spanOf = (finding: Finding, viewLines: readonly string[]): string => {
  const lines = viewLines.slice(finding.startLine - LINE_BASE, finding.endLine);
  const [first = ""] = lines;
  if (lines.length === SOLE_LINE && isAscii(first) && finding.endColumn >= finding.startColumn) {
    const span = Str.slice(finding.startColumn - COLUMN_BASE, finding.endColumn)(first);
    if (Str.isNonEmpty(span)) {
      return span;
    }
  }
  return Arr.join(lines, "\n");
};

const targetOf = (finding: Finding, view: string, viewLines: readonly string[]): string => {
  if (!finding.encoded && Str.isNonEmpty(finding.secret) && Str.includes(finding.secret)(view)) {
    return finding.secret;
  }
  return spanOf(finding, viewLines);
};

const targetsOf = (findings: readonly Finding[], view: string): Targets => {
  const viewLines = Str.split("\n")(view);
  return pipe(
    findings,
    Arr.map((finding): Target => [targetOf(finding, view, viewLines), finding.ruleId]),
    Arr.filter(([secret]) => Str.isNonEmpty(secret)),
    Arr.dedupeWith(([left], [right]) => left === right),
  );
};

const redactOwners = (
  lines: readonly Line[],
  findings: readonly Finding[],
  view: View,
): Effect.Effect<readonly Line[]> => {
  const owned = new Set(
    pipe(
      findings,
      Arr.flatMap((finding) => view.owners.slice(finding.startLine - LINE_BASE, finding.endLine)),
    ),
  );
  return Effect.forEach(
    lines,
    (line, index) => {
      if (owned.has(index)) {
        return redactedLine(line);
      }
      return Effect.succeed(line);
    },
    { concurrency: 1 },
  );
};

const afterFindings = (
  state: Pass,
  findings: readonly Finding[],
  view: View,
): Effect.Effect<Pass> =>
  applyTargets(targetsOf(findings, view.text))(state.lines).pipe(
    Effect.flatMap((applied) => {
      if (applied.count === NO_REDACTIONS) {
        return redactOwners(state.lines, findings, view).pipe(
          Effect.map((lines) => ({
            lines,
            redactions: state.redactions + findings.length,
            done: false,
          })),
        );
      }
      return Effect.succeed({
        lines: applied.value,
        redactions: state.redactions + applied.count,
        done: false,
      });
    }),
  );

const pass =
  (detect: Detector) =>
  (state: Pass): Effect.Effect<Pass, WatashiFailed> => {
    const view = scanView(state.lines);
    return detect(view.text).pipe(
      Effect.flatMap((findings) => {
        if (findings.length === NO_FINDINGS) {
          return Effect.succeed({ ...state, done: true });
        }
        return afterFindings(state, findings, view);
      }),
    );
  };

const passes =
  (detect: Detector) =>
  (state: Pass, round: number): Effect.Effect<Pass, WatashiFailed> => {
    if (state.done || round >= MAX_PASSES) {
      return Effect.succeed(state);
    }
    return pass(detect)(state).pipe(
      Effect.flatMap((next) => passes(detect)(next, round + ROUND_STEP)),
    );
  };

/** @hime5 watashi.mask.incomplete */
const incomplete = WatashiFailed.make({
  reason: REASON.masking,
  message: "伏せても秘密が残ったので送らない",
});

const lastResort =
  (detect: Detector) =>
  (state: Pass): Effect.Effect<Masked, WatashiFailed> => {
    const view = scanView(state.lines);
    return detect(view.text).pipe(
      Effect.flatMap((remaining) => {
        if (remaining.length === NO_FINDINGS) {
          return Effect.succeed({ text: joinLines(state.lines), redactions: state.redactions });
        }
        return redactOwners(state.lines, remaining, view).pipe(
          Effect.flatMap((lines) =>
            detect(scanView(lines).text).pipe(
              Effect.filterOrFail(Arr.isReadonlyArrayEmpty, () => incomplete),
              Effect.as({
                text: joinLines(lines),
                redactions: state.redactions + remaining.length,
              }),
            ),
          ),
        );
      }),
    );
  };

const finish =
  (detect: Detector) =>
  (state: Pass): Effect.Effect<Masked, WatashiFailed> => {
    if (state.done) {
      return Effect.succeed({ text: joinLines(state.lines), redactions: state.redactions });
    }
    return lastResort(detect)(state);
  };

/** @internal */
export const maskWith =
  (detect: Detector) =>
  (text: string): Effect.Effect<Masked, WatashiFailed> =>
    passes(detect)(
      { lines: parseLines(text), redactions: NO_REDACTIONS, done: false },
      OPENING_ROUND,
    ).pipe(Effect.flatMap(finish(detect)));
