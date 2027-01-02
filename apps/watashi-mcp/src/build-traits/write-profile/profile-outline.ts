import { Array as Arr, Schema, pipe } from "effect";

/** @hime5 watashi-mcp.profile-outline.rule-sections-by-name */
export const RULE_SECTION = {
  limits: "limits",
  work: "work",
  communication: "communication",
  who: "who",
  repo: "repo",
} as const;

export const RULE_SECTIONS = [
  RULE_SECTION.limits,
  RULE_SECTION.work,
  RULE_SECTION.communication,
  RULE_SECTION.who,
  RULE_SECTION.repo,
] as const;

export type RuleSection = (typeof RULE_SECTIONS)[number];

/** @hime5 watashi-mcp.profile-outline.unedited-section */
const UNEDITED_SECTION = "who";

const EDITED_SECTIONS = pipe(
  RULE_SECTIONS,
  Arr.filter(
    (section): section is Exclude<RuleSection, typeof UNEDITED_SECTION> =>
      section !== UNEDITED_SECTION,
  ),
);

/** @hime5 watashi-mcp.build-traits.profile-outline.repo */
const Repo = Schema.String.annotate({
  description:
    "The repository or app name the rule applies to, such as masseater.dev, when section is repo. An empty string otherwise",
});

/** @hime5 watashi-mcp.build-traits.profile-outline.ids */
const Ids = Schema.Array(Schema.String).annotate({
  description: "The ids of every rule this line comes from, such as R12",
});

/** @hime5 watashi-mcp.build-traits.profile-outline.merged-rule */
const MergedRule = Schema.Struct({
  section: Schema.Literals(RULE_SECTIONS),
  repo: Repo,
  rule: Schema.NonEmptyString.annotate({ description: "One short imperative sentence" }),
  refs: Schema.Array(Schema.Int).annotate({
    description: "The refs of every trait merged into this rule",
  }),
});

/** @hime5 watashi-mcp.build-traits.profile-outline.merged */
export const Merged = Schema.Struct({ rules: Schema.Array(MergedRule) });

export type MergedValue = typeof Merged.Type;

/** @hime5 watashi-mcp.build-traits.profile-outline.outline-item */
const OutlineItem = Schema.Struct({ text: Schema.NonEmptyString, ids: Ids });

export type ItemValue = typeof OutlineItem.Type;

/** @hime5 watashi-mcp.build-traits.profile-outline.topic */
const Topic = Schema.Struct({
  title: Schema.NonEmptyString.annotate({ description: "One to three words" }),
  items: Schema.Array(OutlineItem),
});

/** @hime5 watashi-mcp.build-traits.profile-outline.edited-section */
const EditedSection = Schema.Struct({
  section: Schema.Literals(EDITED_SECTIONS),
  repo: Repo,
  topics: Schema.Array(Topic),
});

export type EditedSectionValue = typeof EditedSection.Type;

/** @hime5 watashi-mcp.build-traits.profile-outline.edited */
export const Edited = Schema.Struct({
  summary: Schema.Array(Schema.NonEmptyString),
  who: Schema.Array(OutlineItem),
  now: Schema.Array(Schema.NonEmptyString),
  sections: Schema.Array(EditedSection),
});

export type EditedValue = typeof Edited.Type;

/** @hime5 watashi-mcp.build-traits.profile-outline.trait-input */
export type TraitInput = Readonly<{
  ref: number;
  kind: string;
  limited: boolean;
  statement: string;
  supports: number;
  contradicts: number;
  lastSeen: string;
}>;

/** @hime5 watashi-mcp.build-traits.profile-outline.rule */
export type Rule = Readonly<{
  id: number;
  section: RuleSection;
  repo: string;
  rule: string;
  refs: readonly number[];
  weight: number;
}>;
