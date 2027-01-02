import { describe, expect, it } from "@effect/vitest";

import { NUDGE, RECORD_TOOL, needsNudge } from "./analyst-nudge.ts";

/** @hime5 watashi-mcp.analyst-nudge.test.input */
const input = { role: "user", content: '{"sources":[]}' };

/** @hime5 watashi-mcp.analyst-nudge.test.nudged */
const nudged = { role: "user", content: NUDGE };

/** @hime5 watashi-mcp.analyst-nudge.test.done */
const done = { role: "assistant", content: [{ type: "text", text: "done" }] };

/** @hime5 watashi-mcp.analyst-nudge.test.recorded */
const recorded = {
  role: "assistant",
  content: [{ type: "toolCall", name: RECORD_TOOL, arguments: { observations: [] } }],
};

/** @hime5 watashi-mcp.analyst-nudge.test.tool-reply */
const toolReply = { role: "toolResult", content: [{ type: "text", text: "recorded" }] };

describe("needsNudge", () => {
  it("記録を呼ばずに答えたら、もう一度だけ促す", () => {
    expect(needsNudge({ answer: done, newestFirst: [input] })).toBe(true);
  });

  it("この回で記録を呼んでいれば促さない", () => {
    expect(needsNudge({ answer: done, newestFirst: [toolReply, recorded, input] })).toBe(false);
  });

  it("促したあとにまた呼ばなくても、二度は促さない", () => {
    expect(needsNudge({ answer: done, newestFirst: [nudged, done, input] })).toBe(false);
  });

  it("前の回の記録は、この回の呼び出しに数えない", () => {
    expect(needsNudge({ answer: done, newestFirst: [input, toolReply, recorded] })).toBe(true);
  });
});
