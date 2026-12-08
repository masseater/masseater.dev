import type { Option } from "effect";
import { Mount } from "effect/ui";
import type { View } from "effect/ui";
import type { Html } from "effect/ui/html";

import { MosaicViewer, ViewerEvent } from "#/shared/mosaic/index.ts";
import type { ViewerEventValue, ViewerRequestValue } from "#/shared/mosaic/index.ts";

import { MosaicLoading } from "./mosaic-loading.ts";
import { MosaicMessage } from "./mosaic-message.ts";
import type { MosaicMessageValue } from "./mosaic-message.ts";
import { MosaicOverlay } from "./mosaic-overlay.ts";
import type { OverlayState } from "./mosaic-overlay.ts";

/** @hime5 mosaic.mosaic-stage.label */
const LABEL =
  "モザイクアート。ドラッグで移動、ホイールかピンチで拡大、サムネイルを押すと動画の情報が出ます";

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
    .attr("aria-label", LABEL)
    .class("absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing")
    .onMount(
      MosaicViewer({ visit: state.visit, request }).pipe(Mount.map((event) => messageOf(event))),
    ),
  ...overlayOf({ html, state, ready }),
];
