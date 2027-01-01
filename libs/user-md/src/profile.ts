import { Array as Arr, Option, String as Str, pipe } from "effect";

/** @hime5 user-md.profile.profile-line */
type ProfileLine = Readonly<{ text: string; refs: readonly number[] }>;

/** @hime5 user-md.profile.profile-topic */
type ProfileTopic = Readonly<{ title: string; lines: readonly ProfileLine[] }>;

/** @hime5 user-md.profile.profile-section */
type ProfileSection = Readonly<{
  title: string;
  lines: readonly ProfileLine[];
  topics?: readonly ProfileTopic[];
}>;

/** @hime5 user-md.profile.profile-title */
const PROFILE_TITLE = "# USER.md";

/** @hime5 user-md.profile.scope-mark */
const SCOPE_MARK = "In ";

export const scopeTitle = (name: string): string => `${SCOPE_MARK}${name}`;

export const scopeOf = ({ title }: ProfileSection): Option.Option<string> =>
  pipe(
    Option.liftPredicate(title, Str.startsWith(SCOPE_MARK)),
    Option.map(Str.slice(SCOPE_MARK.length)),
  );

export const refsLabel = (refs: readonly number[]): string =>
  pipe(refs, Arr.map(String), Arr.join(" "));

const lineText = ({ text, refs }: ProfileLine): string =>
  Arr.match(refs, {
    onEmpty: () => `- ${text}`,
    onNonEmpty: (some) => `- ${text} [${refsLabel(some)}]`,
  });

const topicText = ({ title, lines }: ProfileTopic): string =>
  pipe(lines, Arr.map(lineText), Arr.prepend(`\n### ${title}`), Arr.join("\n"));

const sectionText = ({ title, lines, topics = [] }: ProfileSection): string => {
  const topicTexts = pipe(topics, Arr.map(topicText));
  return pipe(
    lines,
    Arr.map(lineText),
    Arr.appendAll(topicTexts),
    Arr.prepend(`## ${title}`),
    Arr.join("\n"),
  );
};

export const profileMarkdown = (sections: readonly ProfileSection[]): string =>
  pipe(sections, Arr.map(sectionText), Arr.prepend(PROFILE_TITLE), Arr.join("\n\n"));
