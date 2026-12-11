import { parseJsonlLines } from "claude-code-jsonl-parser";
import type { ParsedLine, UserContentBlock } from "claude-code-jsonl-parser";
import { Array as Arr, Match, Option, String as Str, pipe } from "effect";
import { parseFragment } from "parse5";
import type { DefaultTreeAdapterTypes } from "parse5";

/** @hime5 watashi-mcp.conversation.owner-utterance.utterance */
export type Utterance = Readonly<{ uuid: string; timestamp: string; text: string }>;

/** @hime5 watashi-mcp.conversation.owner-utterance.candidate */
type Candidate = Readonly<{ uuid: string; timestamp: string; owner: boolean; text: string }>;

/** @hime5 watashi-mcp.owner-utterance.human */
const HUMAN = "human";

/** @hime5 watashi-mcp.owner-utterance.machine-prefix */
const MACHINE_PREFIX = "local-command-";

/** @hime5 watashi-mcp.owner-utterance.machine-tags */
const MACHINE_TAGS = new Set(["bash-stdout", "bash-stderr", "task-notification"]);

/** @hime5 watashi-mcp.owner-utterance.wake-tags */
const WAKE_TAGS = new Set(["wake", "relay"]);

const isElement = (node: DefaultTreeAdapterTypes.Node): node is DefaultTreeAdapterTypes.Element =>
  "tagName" in node;

const attrOf = (element: DefaultTreeAdapterTypes.Element, name: string): Option.Option<string> =>
  pipe(
    element.attrs,
    Arr.findFirst((attr) => attr.name === name),
    Option.map((attr) => attr.value),
  );

const textContentOf = (node: DefaultTreeAdapterTypes.Node): string => {
  if ("value" in node) {
    return node.value;
  }
  if ("childNodes" in node) {
    return pipe(node.childNodes, Arr.map(textContentOf), Arr.join(""));
  }
  return "";
};

const textWithoutReminders = (node: DefaultTreeAdapterTypes.Node): string => {
  if (isElement(node) && node.tagName === "system-reminder") {
    return "";
  }
  if ("value" in node) {
    return node.value;
  }
  if ("childNodes" in node) {
    return pipe(node.childNodes, Arr.map(textWithoutReminders), Arr.join(""));
  }
  return "";
};

const hasTag = (node: DefaultTreeAdapterTypes.Node, tags: ReadonlySet<string>): boolean => {
  if (isElement(node) && tags.has(node.tagName)) {
    return true;
  }
  if ("childNodes" in node) {
    return pipe(
      node.childNodes,
      Arr.some((child) => hasTag(child, tags)),
    );
  }
  return false;
};

/** @hime5 watashi-mcp.owner-utterance.relay-tags */
const RELAY_TAGS = new Set(["relay"]);

const isSpokenElement = (element: DefaultTreeAdapterTypes.Element): boolean =>
  (element.tagName === "message" && Option.contains(attrOf(element, "from"), HUMAN)) ||
  (element.tagName === "cited" && Option.contains(attrOf(element, "author"), "user"));

const collectSpoken = (node: DefaultTreeAdapterTypes.Node): readonly string[] => {
  if (isElement(node) && isSpokenElement(node)) {
    return [Str.trim(textContentOf(node))];
  }
  if ("childNodes" in node) {
    return pipe(node.childNodes, Arr.flatMap(collectSpoken));
  }
  return [];
};

const isMachineTag = (tagName: string): boolean =>
  Str.startsWith(MACHINE_PREFIX)(tagName) || MACHINE_TAGS.has(tagName);

const startsWithMachineElement = (fragment: DefaultTreeAdapterTypes.DocumentFragment): boolean =>
  Option.exists(
    Arr.findFirst(fragment.childNodes, (node) => {
      if (isElement(node) && node.tagName === "system-reminder") {
        return false;
      }
      if ("value" in node) {
        return Str.isNonEmpty(Str.trim(node.value));
      }
      return isElement(node);
    }),
    (first) => isElement(first) && isMachineTag(first.tagName),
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
    const fragment = parseFragment(text);
    return Option.some<Candidate>({
      uuid: entry.uuid,
      timestamp: entry.timestamp,
      owner:
        !entry.isSidechain &&
        entry.isCompactSummary !== true &&
        (typedByOwner(entry) || hasTag(fragment, RELAY_TAGS)),
      text,
    });
  }),
  Match.orElse(() => Option.none<Candidate>()),
);

const typedIn = (fragment: DefaultTreeAdapterTypes.DocumentFragment): readonly string[] => {
  if (startsWithMachineElement(fragment)) {
    return [];
  }
  return pipe(
    Str.trim(textWithoutReminders(fragment)),
    Option.liftPredicate(Str.isNonEmpty),
    Option.toArray,
  );
};

const textsOf = (text: string): readonly string[] => {
  const fragment = parseFragment(text);
  if (hasTag(fragment, WAKE_TAGS)) {
    return collectSpoken(fragment);
  }
  return typedIn(fragment);
};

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
