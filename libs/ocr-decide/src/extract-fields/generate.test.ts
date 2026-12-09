import { Array as Arr, Effect, Schema, pipe } from "effect";
import { decode, encode } from "fast-png";
import { expect, test } from "vite-plus/test";

import { ModelApi } from "#/api/index.ts";
import type { Part } from "#/api/index.ts";
import { INVOICE_FIELDS } from "#/fragment/index.ts";
import type { Fragment } from "#/fragment/index.ts";
import { ImageError } from "#/image-error.ts";

import { extractFromImage, rereadLowConfidence } from "./generate.ts";

/** @hime5 ocr-decide.generate.test.size */
const SIZE = { width: 2, height: 2 } as const;

/** @hime5 ocr-decide.generate.test.whole */
const WHOLE = { x0: 0, y0: 0, x1: SIZE.width, y1: SIZE.height } as const;

/** @hime5 ocr-decide.generate.test.unsure */
const UNSURE: readonly Fragment[] = [{ text: "合計", confidence: 0.1, box: WHOLE }];

/** @hime5 ocr-decide.generate.test.jpeg */
const JPEG = Uint8Array.from(Buffer.from("/9j/4AAQSkZJRgABAQAAAQABAAA=", "base64"));

/** @hime5 ocr-decide.generate.test.step */
const STEP = 15_000;

/** @hime5 ocr-decide.generate.test.first */
const FIRST = 1;

/** @hime5 ocr-decide.generate.test.deep */
const DEEP = Arr.makeBy(SIZE.width * SIZE.height, (index) => (index + FIRST) * STEP);

/** @hime5 ocr-decide.generate.test.deep-samples */
const DEEP_SAMPLES = Uint16Array.from(DEEP);

/** @hime5 ocr-decide.generate.test.deep-png */
const DEEP_PNG = encode({ ...SIZE, data: DEEP_SAMPLES, channels: 1, depth: 16 });

/** @hime5 ocr-decide.generate.test.full */
const FULL = 255;

/** @hime5 ocr-decide.generate.test.none */
const NONE = 0;

/** @hime5 ocr-decide.generate.test.red */
const RED = [FULL, NONE, NONE];

/** @hime5 ocr-decide.generate.test.blue */
const BLUE = [NONE, NONE, FULL];

/** @hime5 ocr-decide.generate.test.index */
const INDEX = { red: 0, blue: 1 } as const;

/** @hime5 ocr-decide.generate.test.indexes */
const INDEXES = Uint8Array.from([INDEX.red, INDEX.blue, INDEX.blue, INDEX.red]);

/** @hime5 ocr-decide.generate.test.indexed-png */
const INDEXED_PNG = encode({
  ...SIZE,
  data: INDEXES,
  channels: 1,
  depth: 8,
  palette: [RED, BLUE],
});

/** @hime5 ocr-decide.generate.test.no-cost */
const NO_COST = 0;

/** @hime5 ocr-decide.generate.test.lines-json */
const LinesJson = Schema.fromJsonString(Schema.Struct({ lines: Schema.Array(Schema.String) }));

const samplesOf = (samples: readonly number[]): string =>
  pipe(
    samples,
    Arr.map((sample) => `${sample}`),
    Arr.join(" "),
  );

const seenIn = (part: Part): readonly string[] => {
  if (part.type === "text") {
    return [];
  }
  const { depth, channels, data } = decode(part.png);
  return [`${depth} bit, ${channels} channels, ${samplesOf([...data])}`];
};

const contentOf = (parts: readonly Part[]): Effect.Effect<string> => {
  const lines = pipe(parts, Arr.flatMap(seenIn));
  return Effect.orDie(Schema.encodeEffect(LinesJson)({ lines }));
};

/** @hime5 ocr-decide.generate.test.echo */
const echo = ModelApi.of({
  choose: () => Effect.die("unused"),
  probability: () => Effect.die("unused"),
  generateJson: ({ parts }) =>
    Effect.map(contentOf(parts), (content) => ({ content, costUsd: NO_COST })),
});

const reread = (image: Uint8Array): Effect.Effect<readonly string[], ImageError> =>
  rereadLowConfidence({ image, fragments: UNSURE }).pipe(
    Effect.map(({ fragments }) =>
      pipe(
        fragments,
        Arr.map(({ text }) => text),
      ),
    ),
    Effect.provideService(ModelApi, echo),
    Effect.catchTag("ModelError", Effect.die),
  );

const failureOf = <Value, Failure>(effect: Effect.Effect<Value, Failure>): Promise<Failure> =>
  effect.pipe(Effect.flip, Effect.runPromise);

test("fails with ImageError instead of throwing when the image is not a PNG", () =>
  expect(failureOf(reread(JPEG))).resolves.toBeInstanceOf(ImageError));

test("keeps 16-bit samples in the line it cuts out", () =>
  expect(Effect.runPromise(reread(DEEP_PNG))).resolves.toStrictEqual([
    `16 bit, 1 channels, ${samplesOf(DEEP)}`,
  ]));

test("turns palette indexes into colours in the line it cuts out", () =>
  expect(Effect.runPromise(reread(INDEXED_PNG))).resolves.toStrictEqual([
    `8 bit, 3 channels, ${samplesOf([...RED, ...BLUE, ...BLUE, ...RED])}`,
  ]));

test("does not send an image that is not a PNG to the model as image/png", () => {
  const extracted = extractFromImage({ image: JPEG, fields: INVOICE_FIELDS }).pipe(
    Effect.provideService(ModelApi, echo),
  );
  return expect(failureOf(extracted)).resolves.toBeInstanceOf(ImageError);
});
