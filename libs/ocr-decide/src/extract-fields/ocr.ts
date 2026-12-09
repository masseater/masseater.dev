import { Effect, Array as Arr, String as Str, pipe } from "effect";
import type { WorkerOptions } from "tesseract.js";

import type { Fragment } from "#/fragment/index.ts";
import { OcrError } from "#/ocr-error.ts";

/** @hime5 ocr-decide.ocr.request */
export interface OcrRequest {
  readonly image: Uint8Array;
}

/** @hime5 ocr-decide.ocr.options */
export interface OcrOptions {
  readonly languages?: readonly string[];
  readonly worker?: Partial<WorkerOptions>;
}

/** @hime5 ocr-decide.ocr.default-languages */
const DEFAULT_LANGUAGES = ["jpn", "eng"] as const;

/** @hime5 ocr-decide.ocr.percent */
const PERCENT = 100;

/** @hime5 ocr-decide.ocr.blocks */
const BLOCKS = { blocks: true } as const;

/** @hime5 ocr-decide.ocr.space-between-cjk */
const SPACE_BETWEEN_CJK =
  /(?<=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー])\s+(?=[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー])/gu;

const failure = (cause: unknown): OcrError => OcrError.make({ reason: String(cause) });

export const readFragments = ({
  image,
  languages = DEFAULT_LANGUAGES,
  worker = {},
}: OcrRequest & OcrOptions): Effect.Effect<readonly Fragment[], OcrError> =>
  Effect.acquireUseRelease(
    Effect.tryPromise({ try: () => import("tesseract.js"), catch: failure }).pipe(
      Effect.flatMap(({ OEM, createWorker }) =>
        Effect.tryPromise({
          try: () => createWorker([...languages], OEM.LSTM_ONLY, worker),
          catch: failure,
        }),
      ),
    ),
    (tesseract) =>
      Effect.tryPromise({ try: () => tesseract.recognize(image, {}, BLOCKS), catch: failure }),
    (tesseract) => Effect.promise(() => tesseract.terminate()),
  ).pipe(
    Effect.map(({ data }) =>
      pipe(
        data.blocks ?? [],
        Arr.flatMap((block) => block.paragraphs),
        Arr.flatMap((paragraph) => paragraph.lines),
        Arr.map((line) => ({
          text: pipe(line.text, Str.trim, Str.replaceAll(SPACE_BETWEEN_CJK, "")),
          confidence: line.confidence / PERCENT,
          box: line.bbox,
        })),
        Arr.filter(({ text }) => text !== ""),
      ),
    ),
    Effect.withSpan("ocr-decide.ocr"),
  );
