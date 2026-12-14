import { Button, FileButton } from "@masseater.dev/effect-ui";
import { Array as Arr, Option, pipe } from "effect";
import { Component } from "effect/ui";
import { Html } from "effect/ui/html";

import { SAMPLES } from "#/extraction/index.ts";
import { messages } from "#/messages.ts";
import { LoadPicture, loadPictureLive } from "#/pick-picture/load-picture.ts";
import {
  PicturePickerEvents,
  PicturePickerMessage,
  PicturePickerStatus,
} from "#/pick-picture/messages.ts";

const statusText = PicturePickerStatus.match({
  None: () => "",
  Loading: ({ name }) => name,
  Failed: () => messages.text("unreadable"),
  Ready: ({ name }) => name,
});

/** @hime5 ocr-decide.picture-picker.cleared */
const CLEARED = PicturePickerEvents.ChangedPicture({ picture: Option.none() });

/** @stability experimental */
export const PicturePickerNoDeps = Html.component({
  name: "PicturePicker",
  model: PicturePickerStatus,
  message: PicturePickerMessage,
  events: PicturePickerEvents,
}).make({
  init: () => PicturePickerStatus.None(),
  update: {
    ChoseFiles: (step, { files }) =>
      Option.match(Arr.head(files), {
        onNone: () => step.model,
        onSome: (file) =>
          step
            .set(PicturePickerStatus.Loading({ name: file.name }))
            .emit(CLEARED)
            .run(LoadPicture.make({ name: file.name, source: file })),
      }),
    ClickedSample: (step, { name }) =>
      step
        .set(PicturePickerStatus.Loading({ name }))
        .emit(CLEARED)
        .run(LoadPicture.make({ name, source: `${import.meta.env.BASE_URL}samples/${name}` })),
    LoadedPicture: (step, { picture }) =>
      step
        .set(PicturePickerStatus.Ready({ name: picture.name }))
        .emit(PicturePickerEvents.ChangedPicture({ picture: Option.some(picture) })),
    FailedLoadPicture: (step, { name }) => step.set(PicturePickerStatus.Failed({ name })),
  },
  view: (html, model) =>
    html.div.class("flex flex-wrap items-center gap-2").children(
      FileButton({
        html,
        label: messages.text("image"),
        accept: Option.some("image/*"),
        onChoose: (files) => PicturePickerMessage.ChoseFiles({ files }),
      }),
      pipe(
        SAMPLES,
        Arr.map(({ name, label }) =>
          Button({
            html,
            variant: "outline",
            onPress: PicturePickerMessage.ClickedSample({ name }),
          })
            .key(name)
            .children(label()),
        ),
      ),
      html.output.class("text-muted-foreground text-xs").children(statusText(model)),
    ),
});

/** @stability experimental */
export const PicturePicker = PicturePickerNoDeps.pipe(Component.provide(loadPictureLive));
