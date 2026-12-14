import type { Option } from "effect";
import { Mount } from "effect/ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { messages } from "#/messages.ts";
import { MosaicViewer, ViewerEvent } from "#/mosaic/index.ts";
import type { ViewerEventValue, ViewerRequestValue } from "#/mosaic/index.ts";

import { MosaicLoading } from "./mosaic-loading.ts";
import { MosaicMessage } from "./mosaic-message.ts";
import type { MosaicMessageValue } from "./mosaic-message.ts";
import { MosaicOverlay } from "./mosaic-overlay.ts";
import type { OverlayState } from "./mosaic-overlay.ts";

const messageOf = (event: ViewerEventValue): MosaicMessageValue =>
  ViewerEvent.match(event, {
    Restored: () => MosaicMessage.Restored(),
    Changed: ({ snapshot }) => MosaicMessage.Viewed(snapshot),
  });

const overlayOf = ({
  html,
  state,
  ready,
}: Readonly<{
  html: Html.H<MosaicMessageValue>;
  state: OverlayState;
  ready: boolean;
}>): View.Children<MosaicMessageValue, never> => {
  if (ready) {
    return MosaicOverlay({ html, state });
  }
  return [MosaicLoading(html)];
};

/** @stability experimental */
export const MosaicStage = ({
  html,
  state,
  ready,
  request,
  restored,
}: Readonly<{
  html: Html.H<MosaicMessageValue>;
  state: OverlayState;
  ready: boolean;
  request: Option.Option<ViewerRequestValue>;
  restored: number;
}>): View.Children<MosaicMessageValue, never> => [
  html.canvas
    .key(`viewer-${restored}`)
    .attr("aria-label", messages.text("stage"))
    .class("absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing")
    .onMount(
      MosaicViewer({ visit: state.visit, request }).pipe(Mount.map((event) => messageOf(event))),
    ),
  ...overlayOf({ html, state, ready }),
];
