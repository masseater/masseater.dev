import type { LocalizedText } from "@masseater.dev/plover";

import { messages } from "#/messages.ts";
import { mosaicTitle } from "#/mosaic/index.ts";

/** @stability experimental */
export const creditsTitle = (slug: string): LocalizedText =>
  messages.text("creditsTitle", { mosaic: mosaicTitle(slug) });
