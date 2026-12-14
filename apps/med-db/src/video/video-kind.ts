import type { LocalizedText } from "@masseater.dev/plover";

import type { VideoKind } from "#/catalog/index.ts";
import { messages } from "#/messages.ts";

export { VIDEO_KINDS } from "#/catalog/index.ts";
export type { VideoKind } from "#/catalog/index.ts";

/** @stability experimental */
export const kindLabel = (kind: VideoKind): LocalizedText =>
  ({
    medley: () => messages.text("kindMedley"),
    collab: () => messages.text("kindCollab"),
    single: () => messages.text("kindSingle"),
    other: () => messages.text("kindOther"),
  })[kind]();
