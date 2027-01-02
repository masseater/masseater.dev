import { Array as Arr, Record as Rec, Schema } from "effect";

/** @hime5 sundries.decide-input.max-questions */
export const MAX_QUESTIONS = 64;

/** @hime5 sundries.decide-input.min-questions */
const MIN_QUESTIONS = 1;

/** @hime5 sundries.decide-input.max-snippet-chars */
const MAX_SNIPPET_CHARS = 8000;

/** @hime5 sundries.decide-input.max-state-chars */
const MAX_STATE_CHARS = 24_000;

/** @hime5 sundries.decide-input.min-options */
const MIN_OPTIONS = 2;

/** @hime5 sundries.decide-input.max-options */
const MAX_OPTIONS = 16;

/** @hime5 sundries.decide-input.max-chars */
const MAX_CHARS = 1000;

/** @hime5 sundries.decide-input.no-chars */
const NO_CHARS = 0;

/** @hime5 sundries.decide-choices.decide-input.text */
const Text = Schema.NonEmptyString.check(Schema.isMaxLength(MAX_CHARS));

/** @hime5 sundries.decide-choices.decide-input.snippets */
const Snippets = Schema.Record(
  Schema.String,
  Schema.String.check(Schema.isMaxLength(MAX_SNIPPET_CHARS)),
);

/** @hime5 sundries.decide-choices.decide-input.criteria */
const Criteria = Schema.Record(Schema.String, Text).check(
  Schema.isMinProperties(MIN_OPTIONS),
  Schema.isMaxProperties(MAX_OPTIONS),
);

/** @hime5 sundries.decide-choices.decide-input.choice-question */
export const ChoiceQuestion = Schema.Struct({
  type: Schema.Literal("choice"),
  instructions: Text,
  criteria: Criteria.annotate({ description: "Option id to when that option is right" }),
});

/** @hime5 sundries.decide-choices.decide-input.questions */
const Questions = Schema.Record(Schema.String, ChoiceQuestion).check(
  Schema.isMinProperties(MIN_QUESTIONS),
  Schema.isMaxProperties(MAX_QUESTIONS),
);

const stateChars = (snippets: Readonly<Record<string, string>>): number =>
  Arr.reduce(Rec.values(snippets), NO_CHARS, (total, text) => total + text.length);

/** @hime5 sundries.decide-choices.decide-input.decide-input */
export const DecideInput = Schema.Struct({
  snippets: Snippets.annotate({
    description: "Named pieces of text the questions refer to as state.snippets.<name>",
  }),
  questions: Questions.annotate({ description: `1 to ${String(MAX_QUESTIONS)} choice questions` }),
}).check(Schema.makeFilter(({ snippets }) => stateChars(snippets) <= MAX_STATE_CHARS));

/** @hime5 sundries.decide-choices.decide-input.choice-answer */
export const ChoiceAnswer = Schema.Struct({
  choice: Schema.String,
  probabilities: Schema.optionalKey(Schema.Record(Schema.String, Schema.Finite)),
});

/** @hime5 sundries.decide-choices.decide-input.decided */
export const Decided = Schema.Struct({
  answers: Schema.Record(Schema.String, ChoiceAnswer),
});
