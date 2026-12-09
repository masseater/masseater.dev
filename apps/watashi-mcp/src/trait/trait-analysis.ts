import { Schema } from "effect";

import { STANCES, TRAIT_KINDS, TRAIT_ORIGINS } from "#/db/index.ts";

const TraitKind = Schema.Literals(TRAIT_KINDS).annotate({
  description:
    "rule: a rule or prohibition the owner wants followed. preference: a taste. stack: technology and tools to use or avoid. workstyle: how work proceeds. communication: how to report and write. value: a judgement criterion. background: the owner's role and environment",
});

/** @hime5 watashi-mcp.trait.trait-analysis.statement */
const Statement = Schema.NonEmptyString.annotate({
  description:
    "One English sentence an agent can follow as is, even when the source is Japanese. Write rules as imperatives such as 'Do X' or 'Never do X'. Never write Japanese",
});

/** @hime5 watashi-mcp.trait.trait-analysis.limited */
const Limited = Schema.Boolean.annotate({
  description:
    "true only when the source says the trait applies just to the project or repository named in the source's [brackets]. false when it applies to the owner in general",
});

/** @hime5 watashi-mcp.trait.trait-analysis.why */
const Why = Schema.String.annotate({
  description:
    "The reason the source gives, as one English sentence, or an empty string when it gives none. Never write Japanese",
});

/** @hime5 watashi-mcp.trait.trait-analysis.source-ref */
const SourceRef = Schema.NonEmptyString.annotate({
  description: "The ref of the source the quote is taken from, exactly as given",
});

/** @hime5 watashi-mcp.trait.trait-analysis.trait-ref */
const TraitRef = Schema.NonEmptyString.annotate({
  description: "The ref of one of the candidate traits listed for this source, exactly as given",
});

/** @hime5 watashi-mcp.trait.trait-analysis.quote */
const Quote = Schema.NonEmptyString.annotate({
  description:
    "A verbatim excerpt of the source text that shows the trait. Copy it character by character",
});

/** @hime5 watashi-mcp.trait.trait-analysis.trait-source */
const TraitSource = Schema.Struct({
  ref: Schema.String,
  origin: Schema.Literals(TRAIT_ORIGINS),
  at: Schema.String,
  scope: Schema.String,
  text: Schema.String,
});

/** @hime5 watashi-mcp.trait.trait-analysis.asked-source */
const AskedSource = Schema.Struct({
  ref: Schema.String,
  text: Schema.String,
  candidates: Schema.Array(Schema.String),
});

/** @hime5 watashi-mcp.trait.trait-analysis.known-trait */
const KnownTrait = Schema.Struct({
  ref: Schema.String,
  kind: Schema.Literals(TRAIT_KINDS),
  statement: Schema.String,
});

/** @hime5 watashi-mcp.trait.trait-analysis.analysis-request */
const AnalysisRequest = Schema.Struct({
  sources: Schema.Array(AskedSource),
  traits: Schema.Array(KnownTrait),
});

/** @hime5 watashi-mcp.trait-analysis.draft */
const Draft = {
  kind: TraitKind,
  limited: Limited,
  statement: Statement,
  why: Why,
};

/** @hime5 watashi-mcp.trait.trait-analysis.linked */
const Linked = Schema.Struct({
  action: Schema.Literals(STANCES),
  source: SourceRef,
  quote: Quote,
  trait: TraitRef,
});

/** @hime5 watashi-mcp.trait.trait-analysis.created */
const Created = Schema.Struct({
  action: Schema.Literal("new"),
  source: SourceRef,
  quote: Quote,
  ...Draft,
});

/** @hime5 watashi-mcp.trait.trait-analysis.replacing */
const Replacing = Schema.Struct({
  action: Schema.Literal("replace"),
  source: SourceRef,
  quote: Quote,
  trait: TraitRef,
  ...Draft,
});

/** @hime5 watashi-mcp.trait.trait-analysis.observation */
const Observation = Schema.Union([Linked, Created, Replacing]);

/** @hime5 watashi-mcp.trait.trait-analysis.analysis-result */
export const AnalysisResult = Schema.Struct({
  observations: Schema.Array(Observation),
});

export type TraitSourceValue = typeof TraitSource.Type;

export type KnownTraitValue = typeof KnownTrait.Type;

export type AnalysisRequestValue = typeof AnalysisRequest.Type;

export type ObservationValue = typeof Observation.Type;

export type AnalysisResultValue = typeof AnalysisResult.Type;
