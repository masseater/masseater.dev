import { it } from "@effect/vitest";
import { Effect, Option } from "effect";
import { HtmlLocator, HtmlScene } from "effect/ui/html/testing";

import { DIRECT } from "#/extraction/index.ts";
import { messages } from "#/messages.ts";
import { RunPanelMessage } from "#/run-extract/messages.ts";
import { RunExtract } from "#/run-extract/run-extract.ts";

import { RunPanelNoDeps } from "./run-panel.ts";

/** @hime5 ocr-decide.run-panel.test.props */
const PROPS = {
  picture: Option.some({
    name: "invoice.png",
    url: "/samples/invoice.png",
    source: "/samples/invoice.png",
  }),
  way: DIRECT.key,
};

/** @hime5 ocr-decide.run-panel.test.run */
const RUN = HtmlLocator.role("button", { name: messages.text("run") });

/** @hime5 ocr-decide.run-panel.test.key */
const KEY = HtmlLocator.placeholder(messages.text("apiKey"));

/** @hime5 ocr-decide.run-panel.test.with-key */
const withKey = Effect.gen(function* withKey() {
  const scene = yield* HtmlScene.make(RunPanelNoDeps, PROPS);
  return scene.type(KEY, "sk-test");
});

it.effect("keeps the button disabled until a key is typed", () =>
  Effect.gen(function* body() {
    const scene = yield* HtmlScene.make(RunPanelNoDeps, PROPS);
    scene.expect(RUN).toBeDisabled().type(KEY, "sk-test").expect(RUN).toBeDisabled(false);
  }),
);

it.effect("runs the extraction with the typed key and shows the lines", () =>
  Effect.gen(function* body() {
    const scene = yield* withKey;
    scene
      .click(RUN)
      .expectExact(RunExtract)
      .resolve(
        RunExtract,
        RunPanelMessage.SucceededExtract({ lines: [{ label: "合計", value: "1,000" }] }),
      )
      .expect(HtmlLocator.role("table"))
      .toExist()
      .expect(HtmlLocator.role("cell"))
      .toHaveText("1,000");
  }),
);

it.effect("shows the reason when the extraction fails", () =>
  Effect.gen(function* body() {
    const scene = yield* withKey;
    scene
      .click(RUN)
      .expectExact(RunExtract)
      .resolve(RunExtract, RunPanelMessage.FailedExtract({ reason: "boom" }))
      .expect(HtmlLocator.role("alert"))
      .toHaveText("boom");
  }),
);
