import type { definePlugin } from "@r_masseater/h56m";
import { betterleaks } from "@r_masseater/h56m-rules";
import { chosenIn } from "@r_masseater/h56m/detector";
import { Array as Arr, pipe } from "effect";

/** @hime5 watashi.secret-rules.id-prefixes */
const ID_PREFIXES = pipe(
  [
    "session",
    "cse",
    "cmsg",
    "toolu",
    "srvtoolu",
    "msg",
    "req",
    "chan",
    "env",
    "trig",
    "user",
    "file",
    "call",
    "agent",
  ],
  Arr.map((prefix) => `"${prefix}_"`),
  Arr.join(", "),
);

/** @hime5 watashi.secret-rules.conversation */
const CONVERSATION: Parameters<typeof definePlugin>[0] = {
  rules: {
    "pasted-token": {
      meta: { description: "High-entropy token pasted into a conversation" },
      regex: String.raw`(?:^|[^A-Za-z0-9_\-])([A-Za-z0-9_\-]{32,256})(?:[^A-Za-z0-9_\-]|$)`,
      confidence: "medium",
      filter: `entropy(finding["secret"]) < 4.0 || !(finding["secret"] matches "[A-Z]" && finding["secret"] matches "[a-z]" && finding["secret"] matches "[0-9]") || startsWithAny(finding["secret"], [${ID_PREFIXES}])`,
    },
  },
};

/**
 * @hime5 watashi.secret-rules.secret-rules
 * @internal
 */
export const SECRET_RULES = [
  ...chosenIn("betterleaks", betterleaks()),
  ...chosenIn("watashi", CONVERSATION),
];
