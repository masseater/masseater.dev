import { expect, it } from "vite-plus/test";

import { isSilent, linesOf } from "./findings.ts";

/** @hime5 upstream-check.findings.test.labs */
const LABS = { repository: "labs", directory: "/tmp/checkouts/labs" };

/** @hime5 upstream-check.findings.test.found */
const FOUND =
  "/tmp/checkouts/labs/package.json:3 upstream a after 1.0.0: 1.1.0\npnpm-workspace.yaml:9 overrides b\n";

it("見つけた行に、それがどのリポジトリの行かを付け、取得先のパスを除く", () => {
  expect(linesOf(LABS, { output: FOUND })).toStrictEqual([
    "labs package.json:3 upstream a after 1.0.0: 1.1.0",
    "labs pnpm-workspace.yaml:9 overrides b",
  ]);
  expect(linesOf(LABS, { output: "" })).toStrictEqual([]);
});

it("何も言わずに失敗したコマンドだけを、壊れたとみなす", () => {
  expect([
    isSilent({ valid: false, output: "" }),
    isSilent({ valid: false, output: FOUND }),
    isSilent({ valid: true, output: "" }),
  ]).toStrictEqual([true, false, false]);
});
