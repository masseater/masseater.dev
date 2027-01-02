import { Option } from "effect";
import { expect, it } from "vite-plus/test";

import { findingsOf, searchTermOf } from "./model-use.ts";
import { modelsIn } from "./models-in.ts";

/** @hime5 workers-ai-check.model-use.test.flash */
const FLASH = "@cf/zai-org/glm-5.3-flash";

/** @hime5 workers-ai-check.model-use.test.inkling */
const INKLING = "@cf/thinkingmachines/inkling-2-small";

/** @hime5 workers-ai-check.model-use.test.gone */
const GONE = "@cf/meta/llama-2-7b-chat-int8";

it("コードの文字列からモデル名を重ねずに集める", () => {
  const text = `const model = "${FLASH}";\nconst fallback = ["cloudflare/${INKLING}", \`${FLASH}\`];\n// ${GONE}`;

  expect(modelsIn([{ file: "models.ts", text }])).toStrictEqual([INKLING, FLASH]);
});

it("文の中に出てくる名前は、使っているモデルに数えない", () => {
  const text = `const hint = 'Write "cloudflare/${INKLING}", "${FLASH}" or "openrouter/<vendor>/<model>"';`;

  expect(modelsIn([{ file: "models.ts", text }])).toStrictEqual([]);
});

it("検索にはモデル名の最後の区切りを使う", () => {
  expect(searchTermOf(INKLING)).toBe("inkling-2-small");
});

it("廃止の予定があるモデルと一覧に無いモデルだけを挙げる", () => {
  const catalog = [
    { name: FLASH, retiresOn: Option.some("2026-11-20") },
    { name: INKLING, retiresOn: Option.none() },
  ];

  expect(findingsOf({ models: [FLASH, INKLING, GONE], catalog })).toStrictEqual([
    { model: FLASH, problem: "retiring", on: "2026-11-20" },
    { model: GONE, problem: "missing", on: "" },
  ]);
});
