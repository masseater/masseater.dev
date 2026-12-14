import { verbatim } from "@masseater.dev/plover";
import type { LocalizedText } from "@masseater.dev/plover";

import { messages } from "#/config/index.ts";

/** @stability experimental */
export const asOfNote = (time: string): LocalizedText =>
  messages.text("asOf", { time: verbatim(time) });
