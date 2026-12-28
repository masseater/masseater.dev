import { verbatim } from "@r_masseater/plover";
import { Input } from "@r_masseater/plover/ui";
import { Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

/** @hime5 portal.ui.keyword-input.keyword-message */
const KeywordMessage = UiSchema.TaggedEnum({ EditedKeyword: { value: Schema.String } });

/**
 * @hime5 portal.ui.keyword-input.keyword-input
 * @stability experimental
 */
export const KeywordInput = Html.component({
  name: "KeywordInput",
  props: Schema.Struct({ label: Schema.String, given: Schema.String }),
  model: Schema.Struct({ keyword: Schema.String }),
  message: KeywordMessage,
}).make({
  init: ({ props }) => ({ keyword: props.given }),
  update: { EditedKeyword: (step, { value }) => step.evolve({ keyword: value }) },
  view: (html, model) =>
    Input(html, {
      label: verbatim(html.props.label),
      kind: "search",
      autocomplete: "off",
      name: "keyword",
      value: model.keyword,
      placeholder: verbatim(html.props.label),
      onUpdate: (keyword) => KeywordMessage.EditedKeyword({ value: keyword }),
    }).attrs({ enterkeyhint: "search", spellcheck: "false" }),
});
