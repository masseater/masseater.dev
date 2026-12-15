import { Effect, Option, Schema, String as Str, pipe } from "effect";
import { Html, HtmlServer } from "effect/ui/html";
import { expect, test } from "vite-plus/test";

import { verbatim } from "#/i18n/index.ts";

import { Field, Input } from "./field.ts";

/** @hime5 plover.design-system.field.test.stateless */
const stateless = Html.component({
  name: "Stateless",
  props: Schema.Struct({}),
  model: Schema.Struct({}),
  message: Schema.Never,
});

/** @hime5 plover.design-system.field.test.label */
const LABEL = verbatim("Title");

/** @hime5 plover.design-system.field.test.unnamed */
const Unnamed = stateless.make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    // @ts-expect-error an input without a label or an autofill token does not type-check
    Input(html, { value: "" }),
});

/** @hime5 plover.design-system.field.test.invalid */
const Invalid = stateless.make({
  init: () => ({}),
  update: (step) => step.model,
  view: (html) =>
    Field(html, {
      label: LABEL,
      description: Option.none(),
      error: Option.some(verbatim("Enter a title")),
      control: (control) => Input(html, { label: control, autocomplete: "off", value: "" }),
    }),
});

test("an input needs a name and an autofill token, and a field marks its input invalid with the error", () =>
  Effect.gen(function* rendered() {
    const invalid = yield* HtmlServer.renderToHtml(Invalid, {});
    const unnamed = yield* HtmlServer.renderToHtml(Unnamed, {});

    expect({
      invalid: pipe(invalid.html, Str.includes('aria-invalid="true"')),
      error: pipe(invalid.html, Str.includes("Enter a title")),
      unnamed: pipe(unnamed.html, Str.includes("aria-label")),
    }).toStrictEqual({ invalid: true, error: true, unnamed: false });
  }).pipe(Effect.runPromise));
