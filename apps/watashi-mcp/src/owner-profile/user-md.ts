import { profileMarkdown, scopeOf } from "@masseater.dev/user-md";
import { Array as Arr, Option, String as Str, pipe } from "effect";
import type { RootContent } from "mdast";
import { toString } from "mdast-util-to-string";
import remarkParse from "remark-parse";
import { unified } from "unified";

export type ProfileSection = Required<Parameters<typeof profileMarkdown>[0][number]>;

export type ProfileLine = ProfileSection["lines"][number];

export type ProfileTopic = ProfileSection["topics"][number];

/** @hime5 watashi-mcp.user-md.required-sections */
const REQUIRED_SECTIONS = ["Hard limits", "How to work with me", "Communication"];

/** @hime5 watashi-mcp.user-md.section-depth */
const SECTION_DEPTH = 2;

/** @hime5 watashi-mcp.user-md.topic-depth */
const TOPIC_DEPTH = 3;

/** @hime5 watashi-mcp.user-md.ref-open */
const REF_OPEN = "[";

/** @hime5 watashi-mcp.user-md.ref-close */
const REF_CLOSE = "]";

/** @hime5 watashi-mcp.user-md.start */
const START = 0;

/** @hime5 watashi-mcp.user-md.digits */
const DIGITS = /^\d+$/u;

/** @hime5 watashi-mcp.user-md.ref-separator */
const REF_SEPARATOR = /[\s,]+/u;

/** @hime5 watashi-mcp.user-md.markdown-parser */
const markdownParser = unified().use(remarkParse);

const refNumbers = (inside: string): Option.Option<readonly number[]> => {
  const parts = pipe(Str.trim(inside), Str.split(REF_SEPARATOR), Arr.filter(Str.isNonEmpty));
  if (
    Arr.isReadonlyArrayEmpty(parts) ||
    !pipe(
      parts,
      Arr.every((part) => DIGITS.test(part)),
    )
  ) {
    return Option.none();
  }
  return Option.some(pipe(parts, Arr.map(Number)));
};

const refsOf = (raw: string): ProfileLine => {
  const trimmed = Str.trim(raw);
  if (!Str.endsWith(REF_CLOSE)(trimmed)) {
    return { text: trimmed, refs: [] };
  }
  return pipe(
    Str.lastIndexOf(REF_OPEN)(trimmed),
    Option.flatMap((open) => {
      const inside = Str.slice(open + REF_OPEN.length, trimmed.length - REF_CLOSE.length)(trimmed);
      return pipe(
        refNumbers(inside),
        Option.map((refs) => ({
          text: Str.trim(Str.slice(START, open)(trimmed)),
          refs,
        })),
      );
    }),
    Option.getOrElse(() => ({ text: trimmed, refs: [] })),
  );
};

const linesOfNode = (node: RootContent): readonly ProfileLine[] => {
  if (node.type === "list") {
    return pipe(
      node.children,
      Arr.map((item) => Str.trim(toString(item))),
      Arr.filter(Str.isNonEmpty),
      Arr.map(refsOf),
    );
  }
  if (node.type === "paragraph") {
    return pipe(
      Str.split(toString(node), "\n"),
      Arr.map(Str.trim),
      Arr.filter(Str.isNonEmpty),
      Arr.map(refsOf),
    );
  }
  return [];
};

const appendToSection = (section: ProfileSection, node: RootContent): ProfileSection => {
  if (node.type === "heading" && node.depth === TOPIC_DEPTH) {
    return {
      ...section,
      topics: [...section.topics, { title: Str.trim(toString(node)), lines: [] }],
    };
  }
  const items = linesOfNode(node);
  if (Arr.isReadonlyArrayNonEmpty(section.topics)) {
    const last = Arr.lastNonEmpty(section.topics);
    const updated: ProfileTopic = { ...last, lines: [...last.lines, ...items] };
    return { ...section, topics: [...Arr.initNonEmpty(section.topics), updated] };
  }
  return { ...section, lines: [...section.lines, ...items] };
};

const stepSection = (
  sections: readonly ProfileSection[],
  node: RootContent,
): readonly ProfileSection[] => {
  if (node.type === "heading" && node.depth === SECTION_DEPTH) {
    return [...sections, { title: Str.trim(toString(node)), lines: [], topics: [] }];
  }
  if (!Arr.isReadonlyArrayNonEmpty(sections)) {
    return sections;
  }
  return [...Arr.initNonEmpty(sections), appendToSection(Arr.lastNonEmpty(sections), node)];
};

export const parseUserMd = (markdown: string): readonly ProfileSection[] => {
  let sections: readonly ProfileSection[] = [];
  for (const node of markdownParser.parse(markdown).children) {
    sections = stepSection(sections, node);
  }
  return sections;
};

export const renderUserMd = (sections: readonly ProfileSection[]): string =>
  `${profileMarkdown(sections)}\n`;

const sameName =
  (wanted: string) =>
  (name: string): boolean =>
    Str.toLowerCase(name) === Str.toLowerCase(wanted);

export const inScope =
  (scope: Option.Option<string>) =>
  (section: ProfileSection): boolean =>
    Option.match(scopeOf(section), {
      onNone: () => true,
      onSome: (name) => pipe(scope, Option.exists(sameName(name))),
    });

export const linesOf = (section: ProfileSection): readonly ProfileLine[] => [
  ...section.lines,
  ...pipe(
    section.topics,
    Arr.flatMap((topic) => topic.lines),
  ),
];

const hasLines =
  (sections: readonly ProfileSection[]) =>
  (title: string): boolean =>
    pipe(
      sections,
      Arr.some(
        (section) => section.title === title && Arr.isReadonlyArrayNonEmpty(linesOf(section)),
      ),
    );

export const isUserMd = (sections: readonly ProfileSection[]): boolean =>
  pipe(REQUIRED_SECTIONS, Arr.every(hasLines(sections)));
