import { scopeOf } from "@masseater.dev/user-md";
import { Array as Arr, Option, Schema, pipe } from "effect";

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

/** @hime5 portal.profile.no-topics */
const NO_TOPICS: readonly ProfileTopicValue[] = [];

export const topicsOf = (section: ProfileSectionValue): readonly ProfileTopicValue[] =>
  section.topics ?? NO_TOPICS;

export const sectionId = (title: string): string => `section-${encodeURIComponent(title)}`;
