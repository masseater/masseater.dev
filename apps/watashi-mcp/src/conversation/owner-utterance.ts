import { parseJsonlLines } from "claude-code-jsonl-parser";
import type { ParsedLine, UserContentBlock } from "claude-code-jsonl-parser";
import { Array as Arr, Match, Option, String as Str, pipe } from "effect";

import { isRelayed, textsOf } from "./utterance-markup.ts";

/** @hime5 watashi-mcp.conversation.owner-utterance.utterance */
export type Utterance = Readonly<{ uuid: string; timestamp: string; text: string }>;

/** @hime5 watashi-mcp.conversation.owner-utterance.candidate */
type Candidate = Readonly<{ uuid: string; timestamp: string; owner: boolean; text: string }>;

/** @hime5 watashi-mcp.owner-utterance.human */
const HUMAN = "human";

const blockText = Match.type<UserContentBlock>().pipe(
  Match.when({ _kind: "known", type: "text" }, (block) => Option.some(block.text)),
  Match.orElse(() => Option.none<string>()),
);

const contentText = Match.type<string | readonly UserContentBlock[]>().pipe(
  Match.when(Str.isString, (text) => text),
  Match.orElse((blocks) => pipe(blocks, Arr.map(blockText), Arr.getSomes, Arr.join("\n"))),
);

const typedByOwner = (
  entry: Readonly<{ isMeta?: boolean; origin?: Readonly<{ kind: string }> }>,
): boolean =>
  entry.isMeta !== true &&
  Option.match(Option.fromUndefinedOr(entry.origin), {
    onNone: () => true,
    onSome: (origin) => origin.kind === HUMAN,
  });

const candidateOf = Match.type<ParsedLine>().pipe(
  Match.when({ _kind: "known", type: "user" }, (entry) => {
    const text = contentText(entry.message.content);
    return Option.some<Candidate>({
      uuid: entry.uuid,
      timestamp: entry.timestamp,
      owner:
        !entry.isSidechain &&
        entry.isCompactSummary !== true &&
        (typedByOwner(entry) || isRelayed(text)),
      text,
    });
  }),
  Match.orElse(() => Option.none<Candidate>()),
);

const utterancesOf = (candidate: Candidate): readonly Utterance[] =>
  pipe(
    textsOf(candidate.text),
    Arr.filter(Str.isNonEmpty),
    Arr.map((text) => ({ uuid: candidate.uuid, timestamp: candidate.timestamp, text })),
  );

export const ownerUtterances = (jsonl: string): readonly Utterance[] =>
  pipe(
    Arr.fromIterable(parseJsonlLines(jsonl)),
    Arr.map(candidateOf),
    Arr.getSomes,
    Arr.filter((candidate) => candidate.owner),
    Arr.flatMap(utterancesOf),
  );
