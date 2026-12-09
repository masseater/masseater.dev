import { groupOf } from "@r_masseater/node-repo/text";
import { parseJsonlLines } from "claude-code-jsonl-parser";
import type { ParsedLine, UserContentBlock } from "claude-code-jsonl-parser";
import { Array as Arr, Match, Option, String as Str, pipe } from "effect";

/** @hime5 watashi-mcp.conversation.owner-utterance.utterance */
export type Utterance = Readonly<{ uuid: string; timestamp: string; text: string }>;

/** @hime5 watashi-mcp.conversation.owner-utterance.candidate */
type Candidate = Readonly<{ uuid: string; timestamp: string; owner: boolean; text: string }>;

/** @hime5 watashi-mcp.owner-utterance.wake */
const WAKE = /<wake[\s>]/u;

/** @hime5 watashi-mcp.owner-utterance.relay */
const RELAY = /<relay[\s>]/u;

/** @hime5 watashi-mcp.owner-utterance.spoken */
const SPOKEN =
  /<message\b[^>]*\bfrom="human"[^>]*>(?<message>[\s\S]*?)<\/message>|<cited\b[^>]*\bauthor="user"[^>]*>(?<cited>[\s\S]*?)<\/cited>/gu;

/** @hime5 watashi-mcp.owner-utterance.reminder */
const REMINDER = /<system-reminder>[\s\S]*?<\/system-reminder>/gu;

/** @hime5 watashi-mcp.owner-utterance.machine */
const MACHINE = /^<(?:local-command-|bash-stdout|bash-stderr|task-notification)/u;

/** @hime5 watashi-mcp.owner-utterance.human */
const HUMAN = "human";

/** @hime5 watashi-mcp.owner-utterance.entities */
const ENTITIES: readonly (readonly [RegExp, string])[] = [
  [/&lt;/gu, "<"],
  [/&gt;/gu, ">"],
  [/&quot;/gu, '"'],
  [/&#39;/gu, "'"],
  [/&amp;/gu, "&"],
];

const unescape = (text: string): string =>
  Arr.reduce(ENTITIES, text, (current, [pattern, value]) =>
    Str.replaceAll(pattern, value)(current),
  );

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
        (typedByOwner(entry) || RELAY.test(text)),
      text,
    });
  }),
  Match.orElse(() => Option.none<Candidate>()),
);

const spokenOf = (match: RegExpMatchArray): Option.Option<string> =>
  Option.orElse(groupOf("message")(match), () => groupOf("cited")(match));

const spokenIn = (text: string): readonly string[] =>
  pipe(
    Arr.fromIterable(Str.matchAll(SPOKEN)(text)),
    Arr.map(spokenOf),
    Arr.getSomes,
    Arr.map((spoken) => unescape(Str.trim(spoken))),
  );

const typedIn = (text: string): readonly string[] =>
  pipe(
    Str.trim(Str.replaceAll(REMINDER, "")(text)),
    Option.liftPredicate((typed) => Str.isNonEmpty(typed) && !MACHINE.test(typed)),
    Option.toArray,
  );

const textsOf = (text: string): readonly string[] =>
  Match.value(text).pipe(
    Match.when((value) => WAKE.test(value) || RELAY.test(value), spokenIn),
    Match.orElse(typedIn),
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
