import { groupsOf } from "@r_masseater/node-repo/text";
import { Array as Arr, Option, Schema, pipe } from "effect";

/** @hime5 nembrook.answer.seconds-per-minute */
const SECONDS_PER_MINUTE = 60;

/** @hime5 nembrook.answer.clock */
const CLOCK = /^(?<minutes>\d+):(?<seconds>\d{1,2})$/u;

/** @hime5 nembrook.pitch-idea.answer.answer-schema */
export const AnswerSchema = Schema.Struct({
  kind: Schema.Literals(["text", "stack", "join"]),
  parts: Schema.Array(Schema.Struct({ key: Schema.String, seconds: Schema.Finite })),
});

export type Answer = typeof AnswerSchema.Type;

/** @hime5 nembrook.answer.no-answer */
export const NO_ANSWER: Answer = { kind: "text", parts: [] };

/** @hime5 nembrook.pitch-idea.answer.time-schema */
const TimeSchema = Schema.Union([Schema.String, Schema.Finite]);

/** @hime5 nembrook.pitch-idea.answer.raw-part-schema */
const RawPartSchema = Schema.Struct({ key: Schema.String, time: TimeSchema });

/** @hime5 nembrook.pitch-idea.answer.raw-schema */
const RawSchema = Schema.Struct({
  kind: Schema.String,
  parts: RawPartSchema.pipe(Schema.Array, Schema.optionalKey),
});

const secondsOf = (time: number | string): Option.Option<number> =>
  pipe(
    groupsOf(CLOCK)(String(time)),
    Option.map((found) => Number(found["minutes"]) * SECONDS_PER_MINUTE + Number(found["seconds"])),
    Option.orElse(() => Option.some(Number(time))),
    Option.filter((seconds) => Number.isFinite(seconds)),
  );

const kindOf = (kind: string): Answer["kind"] => {
  if (kind === "stack" || kind === "join") {
    return kind;
  }
  return "text";
};

export const answerOf = (raw: unknown): Answer =>
  pipe(
    Schema.decodeUnknownOption(RawSchema)(raw),
    Option.map(({ kind, parts }) => ({
      kind: kindOf(kind),
      parts: pipe(
        parts ?? [],
        Arr.map(({ key, time }) =>
          pipe(
            secondsOf(time),
            Option.map((seconds) => ({ key, seconds })),
          ),
        ),
        Arr.getSomes,
      ),
    })),
    Option.getOrElse(() => NO_ANSWER),
  );
