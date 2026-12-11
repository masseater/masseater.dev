import { Array as Arr, Option, String as Str, pipe } from "effect";
import type { Nodes, RootContent } from "mdast";
import remarkParse from "remark-parse";
import { unified } from "unified";

/** @hime5 watashi-mcp.owner-profile.user-md.profile-line */
export type ProfileLine = Readonly<{ text: string; refs: readonly number[] }>;

/** @hime5 watashi-mcp.owner-profile.user-md.profile-topic */
export type ProfileTopic = Readonly<{ title: string; lines: readonly ProfileLine[] }>;

/** @hime5 watashi-mcp.owner-profile.user-md.profile-section */
export type ProfileSection = Readonly<{
  title: string;
  lines: readonly ProfileLine[];
  topics: readonly ProfileTopic[];
}>;

/** @hime5 watashi-mcp.user-md.document-title */
export const DOCUMENT_TITLE = "# USER.md";

/** @hime5 watashi-mcp.user-md.required-sections */
const REQUIRED_SECTIONS = ["Hard limits", "How to work with me", "Communication"];

/** @hime5 watashi-mcp.user-md.section-depth */
const SECTION_DEPTH = 2;

/** @hime5 watashi-mcp.user-md.topic-depth */
const TOPIC_DEPTH = 3;

/** @hime5 watashi-mcp.user-md.section-mark */
const SECTION_MARK = "## ";

/** @hime5 watashi-mcp.user-md.topic-mark */
const TOPIC_MARK = "### ";

/** @hime5 watashi-mcp.user-md.bullet */
const BULLET = "- ";

/** @hime5 watashi-mcp.user-md.scope-mark */
const SCOPE_MARK = "In ";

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

const nodeText = (node: Nodes): string => {
  if ("value" in node) {
    return node.value;
  }
  if ("children" in node) {
    return pipe(node.children, Arr.map(nodeText), Arr.join(""));
  }
  return "";
};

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
      Arr.map((item) => Str.trim(nodeText(item))),
      Arr.filter(Str.isNonEmpty),
      Arr.map(refsOf),
    );
  }
  if (node.type === "paragraph") {
    return pipe(
      Str.split(nodeText(node), "\n"),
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
      topics: [...section.topics, { title: Str.trim(nodeText(node)), lines: [] }],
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
    return [...sections, { title: Str.trim(nodeText(node)), lines: [], topics: [] }];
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

const refsText = (refs: readonly number[]): string => pipe(refs, Arr.map(String), Arr.join(" "));

const lineText = ({ text, refs }: ProfileLine): string =>
  Arr.match(refs, {
    onEmpty: () => `${BULLET}${text}`,
    onNonEmpty: (some) => `${BULLET}${text} [${refsText(some)}]`,
  });

const topicText = ({ title, lines }: ProfileTopic): string =>
  pipe(lines, Arr.map(lineText), Arr.prepend(`\n${TOPIC_MARK}${title}`), Arr.join("\n"));

const sectionText = ({ title, lines, topics }: ProfileSection): string =>
  pipe(
    [...pipe(lines, Arr.map(lineText)), ...pipe(topics, Arr.map(topicText))],
    Arr.prepend(`${SECTION_MARK}${title}`),
    Arr.join("\n"),
  );

export const renderUserMd = (sections: readonly ProfileSection[]): string =>
  pipe(
    sections,
    Arr.map(sectionText),
    Arr.prepend(DOCUMENT_TITLE),
    Arr.join("\n\n"),
    Str.concat("\n"),
  );

const scopeOf = (section: ProfileSection): Option.Option<string> =>
  pipe(
    Option.liftPredicate(section.title, Str.startsWith(SCOPE_MARK)),
    Option.map(Str.slice(SCOPE_MARK.length)),
  );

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
