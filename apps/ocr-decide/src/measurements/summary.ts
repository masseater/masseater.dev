import type { LocalizedText } from "@masseater.dev/plover";
import type { Run } from "@ocr-decide/measurements/schema";

import { messages } from "#/messages.ts";
import { percent, seconds } from "#/ui/index.ts";

/** @hime5 ocr-decide.summary.second-digits */
const SECOND_DIGITS = 1;

/** @hime5 ocr-decide.summary.none */
const NONE = 0;

/** @stability experimental */
export const secondsOf = (value: number): LocalizedText => seconds(value, SECOND_DIGITS);

/** @stability experimental */
export const rateIn = ({
  rates,
  id,
}: Readonly<{ rates: Readonly<Record<string, number>>; id: string }>): LocalizedText =>
  percent(rates[id] ?? NONE);

export const keyOf = (run: Run): string => `${run.method} ${run.model}`;

/** @stability experimental */
export const wayOf = (run: Run): LocalizedText => {
  if (run.method === "image-generation") {
    return messages.text("wayDirect", { model: run.model });
  }
  if (run.method === "ocr-reread-decision") {
    return messages.text("wayRereadShort", { model: run.model });
  }
  return messages.text("wayOcr", { model: run.model });
};
