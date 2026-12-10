import { Schema } from "effect";

const isHttpsUrl = (value: string): boolean =>
  URL.canParse(value) && new URL(value).protocol === "https:";

/** @hime5 watashi-mcp.memory.memory-source.https-url */
const HttpsUrl = Schema.String.check(Schema.makeFilter(isHttpsUrl));

/** @hime5 watashi-mcp.memory-source.source-fields */
const SourceFields = { url: HttpsUrl, title: Schema.optionalKey(Schema.NonEmptyString) };

/** @hime5 watashi-mcp.memory.memory-source.memory-source */
export const MemorySource = Schema.Struct(SourceFields);

export type MemorySourceValue = typeof MemorySource.Type;
