import { Array as Arr, pipe } from "effect";
import { expect, test } from "vite-plus/test";

import { parseEffect } from "./effect.ts";

/** @hime5 portfolio.effect.test.source */
const source = pipe(
  [
    "// note: 確かめ用",
    "// pass: life persistent",
    "void main() {}",
    "// pass: glow",
    "void main() {}",
    "// pass:",
    "void main() {}",
  ],
  Arr.join("\n"),
);

test("パスの入力は、ほかのパスの出力先と、自分が persistent のときの自分の出力先になる", () => {
  expect(
    pipe(
      parseEffect(source).passes,
      Arr.map(({ inputs }) => inputs),
    ),
  ).toStrictEqual([["life", "glow"], ["life"], ["life", "glow"]]);
});

test("パスの本文には入力の宣言を書かない", () => {
  expect(
    pipe(
      parseEffect(source).passes,
      Arr.map(({ frag }) => frag),
    ),
  ).toStrictEqual(["void main() {}", "void main() {}", "void main() {}"]);
});
