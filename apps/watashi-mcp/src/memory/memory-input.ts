import { MemoView } from "@masseater.dev/watashi-protocol";
import { Schema } from "effect";

import { MEMORY_KINDS } from "#/db/index.ts";
import { Ref } from "#/life-record/index.ts";

import { MemorySource } from "./memory-source.ts";

/** @hime5 watashi-mcp.memory-input.min-one */
const MIN_ONE = 1;

/** @hime5 watashi-mcp.memory-input.default-memory-limit */
export const DEFAULT_MEMORY_LIMIT = 20;

/** @hime5 watashi-mcp.memory-input.max-memory-limit */
const MAX_MEMORY_LIMIT = 100;

/** @hime5 watashi-mcp.memory.memory-input.project */
const Project = Schema.NonEmptyString.annotate({
  description: "A repository, a claude.ai project, or assistant",
});

/** @hime5 watashi-mcp.memory.memory-input.name */
const Name = Schema.NonEmptyString.annotate({
  description:
    "Short kebab-case, unique in the project. An existing name replaces only the fields you pass",
});

/** @hime5 watashi-mcp.memory.memory-input.limit */
const Limit = Schema.Int.check(
  Schema.isBetween({ minimum: MIN_ONE, maximum: MAX_MEMORY_LIMIT }),
).annotate({ description: `Default ${DEFAULT_MEMORY_LIMIT}` });

const Kind = Schema.Literals(MEMORY_KINDS).annotate({
  description:
    "finding: a conclusion verified from sources. decision: something settled. context: the Project overview, named project-overview. Default note",
});

/** @hime5 watashi-mcp.memory.memory-input.tags */
const Tags = Schema.Array(Schema.NonEmptyString).annotate({
  description: "Two to five lowercase words another Project would search for. Replaces the list",
});

/** @hime5 watashi-mcp.memory.memory-input.sources */
const Sources = Schema.Array(MemorySource).annotate({
  description: "Pages you opened. A finding needs at least one",
});

/** @hime5 watashi-mcp.memory.memory-input.as-of */
const AsOf = Schema.String.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/u)).annotate({
  description:
    "YYYY-MM-DD the conclusion was verified or decided. A finding and a decision need it",
});

/** @hime5 watashi-mcp.memory.memory-input.group */
const Group = Schema.NonEmptyString.annotate({
  description:
    "Codename of an NDA engagement. Restricts the memo to calls that pass the same group; omit for unrestricted memos",
});

/** @hime5 watashi-mcp.memory.memory-input.detail */
export const MEMORY_DETAIL = { index: "index", full: "full" } as const;

const Detail = Schema.Literals([MEMORY_DETAIL.index, MEMORY_DETAIL.full]).annotate({
  description: "index omits content, for browsing. Default full",
});

/** @hime5 watashi-mcp.memory-input.memory-fields */
const MemoryFields = {
  kind: Schema.optionalKey(Kind),
  tags: Schema.optionalKey(Tags),
  sources: Schema.optionalKey(Sources),
  asOf: Schema.optionalKey(AsOf),
  group: Schema.optionalKey(Group),
};

/** @hime5 watashi-mcp.memory-input.read-filters */
const ReadFilters = {
  kind: Schema.optionalKey(Kind),
  tag: Schema.optionalKey(Schema.NonEmptyString),
  group: Schema.optionalKey(Group),
  detail: Schema.optionalKey(Detail),
};

/** @hime5 watashi-mcp.memory.memory-input.restore-to */
const RestoreTo = Schema.Int.check(Schema.isGreaterThanOrEqualTo(MIN_ONE)).annotate({
  description: "Revision number from memory_read",
});

/** @hime5 watashi-mcp.memory.memory-input.memory-write-input */
export const MemoryWriteInput = Schema.Struct({
  project: Project,
  name: Name,
  description: Schema.optionalKey(
    Schema.NonEmptyString.annotate({
      description: "One-line summary. Required to create",
    }),
  ),
  content: Schema.optionalKey(
    Schema.NonEmptyString.annotate({ description: "Markdown. Required to create" }),
  ),
  evidence: Schema.optionalKey(
    Schema.Array(Ref).annotate({ description: "Life records this memo is based on" }),
  ),
  view: Schema.optionalKey(MemoView),
  ...MemoryFields,
  retract: Schema.optionalKey(Schema.Literal(true)),
  reason: Schema.optionalKey(Schema.NonEmptyString),
  restoreTo: Schema.optionalKey(RestoreTo),
});

/** @hime5 watashi-mcp.memory.memory-input.memory-read-input */
export const MemoryReadInput = Schema.Struct({
  query: Schema.optionalKey(
    Schema.String.annotate({
      description:
        "Words from the project or topic. Omit to list the newest. Memos are AI-written, never the owner's words",
    }),
  ),
  project: Schema.optionalKey(Project),
  name: Schema.optionalKey(Name),
  ...ReadFilters,
  revisions: Schema.optionalKey(Schema.Boolean),
  limit: Schema.optionalKey(Limit),
});

/** @hime5 watashi-mcp.memory.memory-input.memory-write-tool-input */
export const MemoryWriteToolInput = Schema.Struct({
  project: Project,
  name: Name,
  description: Schema.NonEmptyString.annotate({ description: "One-line summary" }),
  content: Schema.NonEmptyString.annotate({ description: "Markdown. Replaces the whole memo" }),
  evidence: Schema.optionalKey(
    Schema.Array(Ref).annotate({ description: "Life records this memo is based on" }),
  ),
  view: Schema.optionalKey(MemoView),
  ...MemoryFields,
});

/** @hime5 watashi-mcp.memory.memory-input.memory-read-tool-input */
export const MemoryReadToolInput = Schema.Struct({
  query: Schema.optionalKey(
    Schema.String.annotate({
      description:
        "Words from the project or topic. Omit to list the newest. Memos are AI-written, never the owner's words",
    }),
  ),
  project: Schema.optionalKey(Project),
  name: Schema.optionalKey(Name),
  ...ReadFilters,
});

/** @hime5 watashi-mcp.memory-input.revise-target */
const ReviseTarget = { project: Project, name: Name, group: Schema.optionalKey(Group) };

/** @hime5 watashi-mcp.memory.memory-input.memory-revise-input */
export const MemoryReviseInput = Schema.Union([
  Schema.Struct({
    ...ReviseTarget,
    reason: Schema.NonEmptyString.annotate({
      description: "Why the memo is retracted. It stays readable with this reason",
    }),
  }),
  Schema.Struct({
    ...ReviseTarget,
    restoreTo: RestoreTo.annotate({ description: "A revision number from memory_read" }),
  }),
  Schema.Struct({
    ...ReviseTarget,
    group: Group,
    unrestrict: Schema.Literal(true).annotate({
      description: "Make a restricted memo unrestricted. Only when the owner says so",
    }),
  }),
]);

/** @hime5 watashi-mcp.memory.memory-input.profile-input */
export const ProfileInput = Schema.Struct({
  scope: Schema.optionalKey(
    Schema.NonEmptyString.annotate({
      description: "A repository or app. Adds its In <scope> section",
    }),
  ),
  topic: Schema.optionalKey(
    Schema.NonEmptyString.annotate({
      description: "The work at hand. Returns only the related traits instead of USER.md",
    }),
  ),
});

export type MemoryWriteToolValue = typeof MemoryWriteToolInput.Type;

export type MemoryReviseValue = typeof MemoryReviseInput.Type;

export type ProfileValue = typeof ProfileInput.Type;

export type MemoryWriteValue = typeof MemoryWriteInput.Type;

export type MemoryReadValue = typeof MemoryReadInput.Type;
