import { DECISION_MODELS, DEFAULT_GENERATOR_MODEL, METHOD } from "@r_masseater/ocr-decide";
import type { DecisionModel, Method } from "@r_masseater/ocr-decide";
import { Array as Arr, pipe } from "effect";

/** @hime5 ocr-decide.ways.way */
export interface Way {
  readonly key: string;
  readonly method: Method;
  readonly model: DecisionModel;
  readonly label: string;
}

const [CHEAPEST] = DECISION_MODELS;

/** @hime5 ocr-decide.ways.direct */
export const DIRECT: Way = {
  key: `image-generation ${DEFAULT_GENERATOR_MODEL}`,
  method: METHOD.imageGeneration,
  model: CHEAPEST,
  label: `${DEFAULT_GENERATOR_MODEL} に画像を渡す`,
};

/** @hime5 ocr-decide.ways.ways */
export const WAYS: readonly [Way, ...Way[]] = [
  DIRECT,
  ...pipe(
    DECISION_MODELS,
    Arr.flatMap((model): readonly Way[] => [
      {
        key: `ocr-decision ${model.id}`,
        method: METHOD.ocrDecision,
        model,
        label: `OCR してから ${model.id} が選ぶ`,
      },
      {
        key: `ocr-reread-decision ${model.id}`,
        method: METHOD.ocrRereadDecision,
        model,
        label: `OCR、${DEFAULT_GENERATOR_MODEL} で読み直し、${model.id} が選ぶ`,
      },
    ]),
  ),
];
