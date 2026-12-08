import { Array as Arr, String as Str, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { squashBody } from "./squash-message.ts";

/** @hime5 repositories.squash-message.test.subject-width */
const SUBJECT_WIDTH = 80;

/** @hime5 repositories.squash-message.test.none */
const NONE = 0;

/** @hime5 repositories.squash-message.test.once */
const ONCE = 1;

/** @hime5 repositories.squash-message.test.long-subject */
const LONG_SUBJECT = `fix(verify): ${pipe("あ", Str.repeat(SUBJECT_WIDTH))}`;

const linesStarting = (body: string, prefix: string): number =>
  pipe(body, Str.split("\n"), Arr.filter(Str.startsWith(prefix))).length;

test("a pull request of one commit keeps the body of that commit and drops its subject", () => {
  const body = squashBody(["fix(verify): subject\n\nwhy it broke\n\nClaude-Session: s1"]);

  expect(body).toBe("why it broke\n\nClaude-Session: s1");
});

test("several commits keep each subject as it is, with no bullet that would push a long subject past the line limit", () => {
  const body = squashBody([
    `${LONG_SUBJECT}\n\nfirst reason`,
    "refactor(verify): second subject\n\nsecond reason",
  ]);

  expect(Str.split(body, "\n")).toContain(LONG_SUBJECT);
  expect(linesStarting(body, "* ")).toBe(NONE);
});

test("a trailer repeated by every commit appears once", () => {
  const body = squashBody([
    "a: one\n\nreason one\n\nCo-Authored-By: Someone\nClaude-Session: s1",
    "b: two\n\nreason two\n\nCo-Authored-By: Someone\nClaude-Session: s1",
  ]);

  expect(linesStarting(body, "Co-Authored-By")).toBe(ONCE);
  expect(linesStarting(body, "Claude-Session")).toBe(ONCE);
  expect(body).toContain("reason one");
  expect(body).toContain("reason two");
});

test("a pull request without commits has an empty body", () => {
  expect(squashBody([])).toBe("");
});
