import type { LocalizedText } from "@masseater.dev/plover";
import { DECISION_MODELS, DEFAULT_GENERATOR_MODEL, METHOD } from "@r_masseater/ocr-decide";
import type { DecisionModel, Method } from "@r_masseater/ocr-decide";
import { Array as Arr, pipe } from "effect";

import { messages } from "#/messages.ts";

/**
 * @hime5 ocr-decide.ways.way
 * @stability experimental
 */
export interface Way {
  readonly key: string;
  readonly method: Method;
  readonly model: DecisionModel;
  readonly label: () => LocalizedText;
}

const [CHEAPEST] = DECISION_MODELS;

/**
 * @hime5 ocr-decide.ways.direct
 * @stability experimental
 */
export const DIRECT: Way = {
  key: `image-generation ${DEFAULT_GENERATOR_MODEL}`,
  method: METHOD.imageGeneration,
  model: CHEAPEST,
  label: () => messages.text("wayDirect", { model: DEFAULT_GENERATOR_MODEL }),
};

/**
 * @hime5 ocr-decide.ways.ways
 * @stability experimental
 */
export const WAYS: readonly [Way, ...Way[]] = [
  DIRECT,
  ...pipe(
    DECISION_MODELS,
    Arr.flatMap((model): readonly Way[] => [
      {
        key: `ocr-decision ${model.id}`,
        method: METHOD.ocrDecision,
        model,
        label: () => messages.text("wayOcr", { model: model.id }),
      },
      {
        key: `ocr-reread-decision ${model.id}`,
        method: METHOD.ocrRereadDecision,
        model,
        label: () =>
          messages.text("wayReread", { reader: DEFAULT_GENERATOR_MODEL, model: model.id }),
      },
    ]),
  ),
];
