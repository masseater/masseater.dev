import { attributeOf, textOf } from "@r_masseater/quinvaro";
import { Array as Arr, Option, String as Str, pipe } from "effect";
import { parseFragment } from "parse5";
import type { DefaultTreeAdapterTypes } from "parse5";

/** @hime5 watashi-mcp.utterance-markup.machine-prefix */
const MACHINE_PREFIX = "local-command-";

/** @hime5 watashi-mcp.utterance-markup.machine-tags */
const MACHINE_TAGS = new Set(["bash-stdout", "bash-stderr", "task-notification"]);

/** @hime5 watashi-mcp.utterance-markup.wake-tags */
const WAKE_TAGS = new Set(["wake", "relay"]);

const isElement = (node: DefaultTreeAdapterTypes.Node): node is DefaultTreeAdapterTypes.Element =>
  "tagName" in node;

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

const isSpokenElement = (element: DefaultTreeAdapterTypes.Element): boolean =>
  (element.tagName === "message" && Option.contains(attributeOf("from")(element), "human")) ||
  (element.tagName === "cited" && Option.contains(attributeOf("author")(element), "user"));

const collectSpoken = (node: DefaultTreeAdapterTypes.Node): readonly string[] => {
  if (isElement(node) && isSpokenElement(node)) {
    return [Str.trim(textOf(node))];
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

export const textsOf = (text: string): readonly string[] => {
  const fragment = parseFragment(text);
  if (hasTag(fragment, WAKE_TAGS)) {
    return collectSpoken(fragment);
  }
  return typedIn(fragment);
};

/** @hime5 watashi-mcp.utterance-markup.relay-tags */
const RELAY_TAGS = new Set(["relay"]);

export const isRelayed = (text: string): boolean => hasTag(parseFragment(text), RELAY_TAGS);
