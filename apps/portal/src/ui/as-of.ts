import { verbatim } from "@r_masseater/plover";
import type { LocalizedText } from "@r_masseater/plover";

import { messages } from "#/config/index.ts";

/** @stability experimental */
export const asOfNote = (time: string): LocalizedText =>
  messages.text("asOf", { time: verbatim(time) });
