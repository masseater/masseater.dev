import { makeDetector } from "@r_masseater/h56m/detector";
import { Array as Arr, Effect, Order, Redacted, pipe } from "effect";

import { SECRET_RULES } from "#/config/index.ts";
import { WatashiFailed, REASON } from "#/errors.ts";

type SecretScanner = Effect.Success<ReturnType<typeof makeDetector>>;

/** @hime5 watashi.detector.found-secret */
type Found = Effect.Success<ReturnType<SecretScanner["scanText"]>>[number];

/**
 * @hime5 watashi.detector.finding
 * @internal
 */
export type Finding = Readonly<{
  ruleId: string;
  secret: string;
  encoded: boolean;
  startLine: number;
  endLine: number;
  startColumn: number;
  endColumn: number;
}>;

/**
 * @hime5 watashi.detector.detector
 * @internal
 */
export type Detector = (text: string) => Effect.Effect<readonly Finding[], WatashiFailed>;

/** @hime5 watashi.detector.scanned-path */
const SCANNED_PATH = "conversation.jsonl";

/** @hime5 watashi.detector.ranks */
const RANKS: Readonly<Record<Found["confidence"], number>> = { low: 0, medium: 1, high: 2 };

const mostSpecificFirst = Order.flip(
  Order.mapInput(Order.Number, (found: Found) => RANKS[found.confidence]),
);

const unavailable = (failure: { readonly message: string }): WatashiFailed =>
  WatashiFailed.make({ reason: REASON.secrets, message: failure.message });

/**
 * @hime5 watashi.detector.secret-detector
 * @internal
 */
export const secretDetector: Effect.Effect<Detector, WatashiFailed> = makeDetector({
  rules: SECRET_RULES,
}).pipe(
  Effect.mapBoth({
    onFailure: unavailable,
    onSuccess:
      (detector): Detector =>
      (text) =>
        detector.scanText({ path: SCANNED_PATH, text }).pipe(
          Effect.mapBoth({
            onFailure: unavailable,
            onSuccess: (found) =>
              pipe(
                found,
                Arr.sortBy(mostSpecificFirst),
                Arr.map((item): Finding => ({
                  ruleId: item.rule,
                  secret: Redacted.value(item.secret),
                  encoded: item.encoded,
                  startLine: item.line,
                  endLine: item.endLine,
                  startColumn: item.column,
                  endColumn: item.endColumn,
                })),
              ),
          }),
        ),
  }),
);
