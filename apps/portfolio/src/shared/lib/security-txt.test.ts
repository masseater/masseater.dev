import { Array as Arr, Clock, Effect, Number as Num, Option, String as Str, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { securityTxt } from "./security-txt.ts";

/** @hime5 portfolio.security-txt.test.canonical */
const CANONICAL = "https://masseater.dev/.well-known/security.txt";

/** @hime5 portfolio.security-txt.test.validity */
const VALIDITY = { minimum: 15_552_000_000, maximum: 31_536_000_000 };

const expiresIn = (lines: readonly string[], now: number): Option.Option<number> =>
  pipe(
    lines,
    Arr.findFirst(Str.startsWith("Expires: ")),
    Option.map(Str.replace("Expires: ", "")),
    Option.map((value) => Date.parse(value) - now),
  );

test("security.txt は報告先と 1 年以内の期限を返す", () =>
  Effect.runPromise(
    Effect.gen(function* fetchSecurityTxt() {
      const now = yield* Clock.currentTimeMillis;
      const response = yield* securityTxt;
      const lines = yield* Effect.promise(() => response.text()).pipe(Effect.map(Str.split("\n")));

      expect(response.headers.get("Content-Type")).toBe("text/plain; charset=utf-8");
      expect(lines).toStrictEqual([
        "Contact: https://github.com/masseater/masseater.dev/security/advisories/new",
        expect.stringMatching(/^Expires: \d{4}-\d{2}-\d{2}T[\d:.]+Z$/u),
        "Preferred-Languages: ja, en",
        `Canonical: ${CANONICAL}`,
        "",
      ]);
      expect(Option.exists(expiresIn(lines, now), Num.between(VALIDITY))).toBe(true);
    }),
  ));
