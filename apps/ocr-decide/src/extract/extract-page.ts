import { Heading, Page } from "@masseater.dev/plover/ui";
import { Option, Schema } from "effect";
import { UiSchema } from "effect/ui";
import { Html } from "effect/ui/html";

import { WayField } from "#/choose-way/index.ts";
import { AppRoute, COPY } from "#/config/index.ts";
import { DIRECT, PictureSchema } from "#/extraction/index.ts";
import { messages } from "#/messages.ts";
import { PicturePicker, PicturePreview } from "#/pick-picture/index.ts";
import { RunPanel } from "#/run-extract/index.ts";
import { PageLink } from "#/ui/index.ts";

/** @hime5 ocr-decide.extract-page.message */
const ExtractPageMessage = UiSchema.TaggedEnum({
  ChangedPicture: { picture: Schema.Option(PictureSchema) },
  ChangedWay: { way: Schema.String },
});

/** @stability experimental */
export const ExtractPage = Html.component({
  name: "ExtractPage",
  model: Schema.Struct({
    picture: Schema.Option(PictureSchema),
    way: Schema.String,
  }),
  message: ExtractPageMessage,
}).make({
  init: () => ({ picture: Option.none(), way: DIRECT.key }),
  update: {
    ChangedPicture: (step, { picture }) => step.evolve({ picture: () => picture }),
    ChangedWay: (step, { way }) => step.evolve({ way: () => way }),
  },
  view: (html, model) =>
    Page(html.main, { width: "md", gap: "lg" }).children(
      Heading(html, { level: 1, size: "lg" }).attr("translate", "no").children(COPY.title),
      PicturePicker(html, {
        key: "picker",
        onEmit: {
          ChangedPicture: ({ picture }) => ExtractPageMessage.ChangedPicture({ picture }),
        },
      }),
      Option.match(model.picture, {
        onNone: () => false,
        onSome: (picture) => PicturePreview({ html, picture }),
      }),
      WayField({
        html,
        way: model.way,
        onChange: (way) => ExtractPageMessage.ChangedWay({ way }),
      }),
      RunPanel(html, { key: "run", props: model }),
      PageLink({ html, route: AppRoute.Measurements() }).children(messages.text("measurements")),
      PageLink({ html, route: AppRoute.OcrEngines() }).children(messages.text("ocrEngines")),
    ),
});
