import { Unauthorized } from "@distilled.cloud/cloudflare/Errors";
import { Effect } from "effect";
import { expect, test } from "vite-plus/test";

import { readingFrom } from "./unreadable.ts";

/** @hime5 exposure-check.unreadable.test.unauthorized */
const UNAUTHORIZED = new Unauthorized({ message: "Invalid request headers" });

test("読めなかった取得は、API の文言に加えて読みに行った先を名指しする", () =>
  Effect.runPromise(
    Effect.gen(function* namesSource() {
      const failure = yield* Effect.fail(UNAUTHORIZED).pipe(readingFrom("cloudflare"), Effect.flip);

      expect({ source: failure.source, failure: failure.failure }).toStrictEqual({
        source: "cloudflare",
        failure: "Unauthorized: Invalid request headers",
      });
    }),
  ));
