import { Array as Arr, Option, Schema, String as Str, pipe } from "effect";

/** @hime5 portal.watashi.profile.profile-line */
const ProfileLine = Schema.Struct({ text: Schema.String, refs: Schema.Array(Schema.Int) });

/** @hime5 portal.watashi.profile.profile-topic */
const ProfileTopic = Schema.Struct({ title: Schema.String, lines: Schema.Array(ProfileLine) });

/** @hime5 portal.watashi.profile.profile-section */
const ProfileSection = Schema.Struct({
  title: Schema.String,
  lines: Schema.Array(ProfileLine),
  topics: ProfileTopic.pipe(Schema.Array, Schema.optionalKey),
});

/** @hime5 portal.watashi.profile.profile */
export const Profile = Schema.Struct({
  builtAt: Schema.String,
  sections: Schema.Array(ProfileSection),
  sectionsJa: Schema.Array(ProfileSection),
});

/** @hime5 portal.watashi.profile.profile-search */
export const ProfileSearch = Schema.Struct({
  lang: Schema.optional(Schema.Literal("ja")),
  scope: Schema.optional(Schema.String),
});

export type ProfileValue = typeof Profile.Type;

export type ProfileLineValue = typeof ProfileLine.Type;

export type ProfileTopicValue = typeof ProfileTopic.Type;

export type ProfileSectionValue = typeof ProfileSection.Type;

export type ProfileSearchValue = typeof ProfileSearch.Type;

/** @hime5 portal.profile.scope-mark */
const SCOPE_MARK = "In ";

/** @hime5 portal.profile.bullet */
const BULLET = "- ";

const scopeOf = (section: ProfileSectionValue): Option.Option<string> =>
  pipe(
    Option.liftPredicate(section.title, Str.startsWith(SCOPE_MARK)),
    Option.map(Str.slice(SCOPE_MARK.length)),
  );

export const scopesOf = (sections: readonly ProfileSectionValue[]): readonly string[] =>
  pipe(sections, Arr.map(scopeOf), Arr.getSomes);

const shownIn =
  (scope: Option.Option<string>) =>
  (section: ProfileSectionValue): boolean =>
    Option.match(scopeOf(section), {
      onNone: () => true,
      onSome: (name) =>
        pipe(scope, Option.match({ onNone: () => true, onSome: (wanted) => wanted === name })),
    });

const languageOf =
  (lang: ProfileSearchValue["lang"]) =>
  (profile: ProfileValue): readonly ProfileSectionValue[] =>
    Option.match(Option.fromUndefinedOr(lang), {
      onNone: () => profile.sections,
      onSome: () => profile.sectionsJa,
    });

export const sectionsOf =
  ({ lang, scope }: ProfileSearchValue) =>
  (profile: ProfileValue): readonly ProfileSectionValue[] => {
    const shown = shownIn(Option.fromUndefinedOr(scope));
    return pipe(languageOf(lang)(profile), Arr.filter(shown));
  };

export const refsLabel = (refs: readonly number[]): string =>
  pipe(refs, Arr.map(String), Arr.join(" "));

const lineText = ({ text, refs }: ProfileLineValue): string =>
  Arr.match(refs, {
    onEmpty: () => `${BULLET}${text}`,
    onNonEmpty: (some) => `${BULLET}${text} [${refsLabel(some)}]`,
  });

/** @hime5 portal.profile.no-topics */
const NO_TOPICS: readonly ProfileTopicValue[] = [];

export const topicsOf = (section: ProfileSectionValue): readonly ProfileTopicValue[] =>
  section.topics ?? NO_TOPICS;

const topicText = (topic: ProfileTopicValue): string =>
  pipe(topic.lines, Arr.map(lineText), Arr.prepend(`\n### ${topic.title}`), Arr.join("\n"));

const sectionText = (section: ProfileSectionValue): string => {
  const topics = pipe(topicsOf(section), Arr.map(topicText));
  return pipe(
    section.lines,
    Arr.map(lineText),
    Arr.appendAll(topics),
    Arr.prepend(`## ${section.title}`),
    Arr.join("\n"),
  );
};

export const markdownOf = (sections: readonly ProfileSectionValue[]): string =>
  pipe(sections, Arr.map(sectionText), Arr.prepend("# USER.md"), Arr.join("\n\n"));

export const sectionId = (title: string): string => `section-${encodeURIComponent(title)}`;
