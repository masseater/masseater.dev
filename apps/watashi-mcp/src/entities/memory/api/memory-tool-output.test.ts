import { Schema } from "effect";
import { describe, expect, it } from "vite-plus/test";

import { ProfileOutput } from "./memory-tool-output.ts";

const readable = Schema.is(ProfileOutput);

describe("ProfileOutput", () => {
  it("accepts traits grouped by the name of their group", () => {
    expect(readable({ traits: { values: [{ id: 1, text: "a" }], habits: [] } })).toBe(true);
  });

  it("rejects traits written as one list", () => {
    expect(readable({ traits: [{ id: 1 }] })).toBe(false);
  });
});
