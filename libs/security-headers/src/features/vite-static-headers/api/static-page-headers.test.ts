import { Array as Arr, Effect, String as Str, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { bundleHeaders } from "./static-page-headers.ts";

const STYLE_HTML = "<style>a{color:red}</style>";

const OPTIONS = { assetsDir: "assets", scriptSources: {}, headTags: [] } as const;

const ruleLines = (fileNames: readonly string[]): Promise<readonly string[]> =>
  Effect.runPromise(
    pipe(
      fileNames,
      Arr.map((fileName) => ({ fileName, html: STYLE_HTML })),
      bundleHeaders(OPTIONS),
      Effect.map((file) =>
        pipe(
          Str.split("\n")(file),
          Arr.filter((line) => Str.startsWith("/")(line)),
        ),
      ),
    ),
  );

test("the root page gets an exact rule and a nested page gets a prefix rule", () =>
  expect(ruleLines(["index.html", "work/index.html"])).resolves.toStrictEqual([
    "/",
    "/work/*",
    "/assets/*",
  ]));
