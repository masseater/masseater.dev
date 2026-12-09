import { renderSegments } from "@r_masseater/node-repo/mapped-import";

import { parseRpp, outlineSong, segmentsOf } from "#/song/index.ts";
import type { ParseError } from "#/song/index.ts";

/** @hime5 rpp-kit.map.mapped */
export type Mapped =
  | Readonly<{ status: "ok"; code: string }>
  | Readonly<{ status: "error"; error: ParseError }>;

export const mapRpp = (content: string): Mapped => {
  const parsed = parseRpp(content);
  if (parsed.status === "error") {
    return { status: "error", error: parsed.error };
  }
  const segments = segmentsOf({ outline: outlineSong(parsed.root), missing: [] });
  return { status: "ok", code: renderSegments({ content, segments }) };
};
