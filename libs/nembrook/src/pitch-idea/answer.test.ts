import { describe, expect, it } from "vite-plus/test";

import { NO_ANSWER, answerOf } from "./answer.ts";

describe("what Claude answered about an idea", () => {
  it("reads a clock time and a number of seconds", () => {
    const raw = {
      kind: "join",
      parts: [
        { key: "first", time: "1:05" },
        { key: "raised", time: 12.5 },
      ],
    };

    expect(answerOf(raw)).toStrictEqual({
      kind: "join",
      parts: [
        { key: "first", seconds: 65 },
        { key: "raised", seconds: 12.5 },
      ],
    });
  });

  it("leaves out a part whose time it cannot read", () => {
    const raw = { kind: "stack", parts: [{ key: "first", time: "the chorus" }] };

    expect(answerOf(raw)).toStrictEqual({ kind: "stack", parts: [] });
  });

  it("keeps the idea as text when the answer has another shape", () => {
    expect(answerOf({ kind: "mashup" })).toStrictEqual(NO_ANSWER);
    expect(answerOf("no idea")).toStrictEqual(NO_ANSWER);
  });
});
