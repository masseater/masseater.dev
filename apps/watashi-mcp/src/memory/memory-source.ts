import { Schema } from "effect";

const HttpsUrl = Schema.String.check(Schema.isPattern(/^https:\/\//u));

/** @hime5 watashi-mcp.memory-source.source-fields */
const SourceFields = { url: HttpsUrl, title: Schema.optionalKey(Schema.NonEmptyString) };

export const MemorySource = Schema.Struct(SourceFields);

export type MemorySourceValue = typeof MemorySource.Type;
