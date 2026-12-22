import { verbatim } from "@r_masseater/plover";

import { messages } from "#/config/index.ts";

type LocalizedText = ReturnType<typeof verbatim>;

/** @stability experimental */
export const asOfNote = (time: string): LocalizedText =>
  messages.text("asOf", { time: verbatim(time) });
