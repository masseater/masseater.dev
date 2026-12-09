import { expect, it } from "@effect/vitest";
import { Record as Rec, Schema, pipe } from "effect";

import { compactInput } from "./compact-schema.ts";

/** @hime5 mcp-tool-call.compact-schema.test.target */
const TARGET = { target: "draft-2020-12" } as const;

/** @hime5 mcp-tool-call.compact-schema.test.min-count */
const MIN_COUNT = 1;

/** @hime5 mcp-tool-call.tool-call.compact-schema.change */
const Change = Schema.StructWithRest(Schema.Struct({ ref: Schema.String }), [
  Schema.Record(Schema.String, Schema.Unknown),
]);

/** @hime5 mcp-tool-call.tool-call.compact-schema.input */
const Input = Schema.Struct({
  count: Schema.Int.check(Schema.isGreaterThanOrEqualTo(MIN_COUNT)),
  change: Change,
  mode: Schema.Literal(true),
  tags: Schema.NonEmptyArray(Schema.String),
});

it("drops keywords that repeat JSON Schema defaults", () => {
  const schema = pipe(Input, Schema.toStandardSchemaV1, Schema.toStandardJSONSchemaV1);

  expect(compactInput(schema)["~standard"].jsonSchema.input(TARGET)).toStrictEqual({
    type: "object",
    properties: {
      count: { type: "integer", minimum: 1 },
      change: { type: "object", properties: { ref: { type: "string" } }, required: ["ref"] },
      mode: { type: "boolean", enum: [true] },
      tags: { type: "array", minItems: 1, items: { type: "string" } },
    },
    required: ["count", "change", "mode", "tags"],
  });
});

it("keeps properties and literal values named like noise keywords", () => {
  const node = {
    type: "object",
    properties: { additionalProperties: {}, $schema: { type: "string" } },
    default: { additionalProperties: true },
    additionalProperties: false,
  };
  const schema = pipe(Schema.Unknown, Schema.toStandardSchemaV1, Schema.toStandardJSONSchemaV1);
  const fixed = {
    "~standard": {
      ...schema["~standard"],
      jsonSchema: { input: (): typeof node => node, output: (): typeof node => node },
    },
  };

  expect(compactInput(fixed)["~standard"].jsonSchema.input(TARGET)).toStrictEqual(node);
});

it("validates with the original schema", () => {
  const schema = pipe(Input, Schema.toStandardSchemaV1, Schema.toStandardJSONSchemaV1);

  expect(compactInput(schema)["~standard"].validate).toBe(schema["~standard"].validate);
});

/** @hime5 mcp-tool-call.tool-call.compact-schema.node */
type Node = Readonly<Record<string, unknown>>;

const compacted = (node: Node): unknown => {
  const schema = pipe(Schema.Unknown, Schema.toStandardSchemaV1, Schema.toStandardJSONSchemaV1);
  return compactInput({
    "~standard": {
      ...schema["~standard"],
      jsonSchema: { input: (): Node => node, output: (): Node => node },
    },
  })["~standard"].jsonSchema.input(TARGET);
};

/** @hime5 mcp-tool-call.compact-schema.test.unsafe-maximum */
const UNSAFE_MAXIMUM = Number.MAX_VALUE;

/** @hime5 mcp-tool-call.compact-schema.test.safe-maximum */
const SAFE_MAXIMUM = 100;

/** @hime5 mcp-tool-call.compact-schema.test.meaningful */
const MEANINGFUL = {
  "additionalProperties with a schema": {
    type: "object",
    additionalProperties: { type: "string" },
  },
  "additionalProperties false": { type: "object", additionalProperties: false },
  "maximum other than the safe integer bound": { type: "number", maximum: SAFE_MAXIMUM },
  "maximum beyond the safe integer bound": { type: "number", maximum: UNSAFE_MAXIMUM },
  "allOf with a constrained object": {
    allOf: [{ type: "object", required: ["name"] }, { properties: { name: { type: "string" } } }],
  },
  "allOf with a described object": { allOf: [{ type: "object", description: "keep me" }] },
  "prefixItems that differ from items": {
    type: "array",
    prefixItems: [{ type: "string" }, { type: "number" }],
    items: { type: "string" },
  },
  "prefixItems with no items": { type: "array", prefixItems: [{ type: "string" }] },
} as const;

it.each(Rec.toEntries(MEANINGFUL))("keeps %s", (_name, node) => {
  expect(compacted(node)).toStrictEqual(node);
});

/** @hime5 mcp-tool-call.compact-schema.test.noise */
const NOISE: readonly (readonly [Node, Node])[] = [
  [{ type: "object", additionalProperties: true }, { type: "object" }],
  [{ type: "object", additionalProperties: {} }, { type: "object" }],
  [{ $schema: "https://json-schema.org/draft/2020-12/schema", type: "string" }, { type: "string" }],
  [
    { type: "integer", minimum: Number.MIN_SAFE_INTEGER, maximum: Number.MAX_SAFE_INTEGER },
    { type: "integer" },
  ],
  [{ allOf: [{ type: "object" }] }, {}],
  [{ allOf: [{ type: "object" }, { required: ["name"] }] }, { allOf: [{ required: ["name"] }] }],
  [
    { type: "array", prefixItems: [{ type: "string" }], items: { type: "string" } },
    { type: "array", items: { type: "string" } },
  ],
] as const;

it.each(NOISE)("drops the noise in %j", (node, expected) => {
  expect(compacted(node)).toStrictEqual(expected);
});
