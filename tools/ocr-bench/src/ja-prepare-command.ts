import { runMain } from "@r_masseater/node-repo/node-main";
import { Array as Arr, Effect, Equal, FileSystem, Option, Order, Schema, pipe } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import { parquetReadObjects } from "hyparquet";
import sharp from "sharp";

/** @hime5 ocr-bench.ja-prepare-command.repository */
const REPOSITORY = "llm-jp/jawildtext";

/** @hime5 ocr-bench.ja-prepare-command.revision */
const REVISION = "627ca7ea7c224ffe1accff8737991fc2240784fa";

/** @hime5 ocr-bench.ja-prepare-command.long-edge */
const LONG_EDGE = 2048;

/** @hime5 ocr-bench.ja-prepare-command.per-subset */
const PER_SUBSET = 20;

/** @hime5 ocr-bench.ja-prepare-command.one-row */
const ONE_ROW = 1;

/** @hime5 ocr-bench.ja-prepare-command.indent */
const INDENT = { space: 2 } as const;

/** @hime5 ocr-bench.ja-prepare-command.one-direction */
const ONE_DIRECTION = 1;

/** @hime5 ocr-bench.ja-prepare-command.one-at-a-time */
const ONE_AT_A_TIME = { concurrency: 1 } as const;

/** @hime5 ocr-bench.ja-prepare-command.root */
const ROOT = new URL("../", import.meta.url);

/** @hime5 ocr-bench.ja-prepare-command.images */
const IMAGES = new URL(".cache/images/", ROOT).pathname;

/** @hime5 ocr-bench.ja-prepare-command.downloads */
const DOWNLOADS = new URL(".cache/jawildtext/", ROOT).pathname;

/** @hime5 ocr-bench.ja-prepare-command.manifest */
const MANIFEST = new URL("./data/jawildtext.json", ROOT).pathname;

/** @hime5 ocr-bench.ja-prepare-command.handwriting */
const HANDWRITING = "handwriting_ocr/train-00000-of-00006.parquet";

/** @hime5 ocr-bench.ja-prepare-command.receipt */
const RECEIPT = "receipt_kie/train-00000-of-00008.parquet";

/** @hime5 ocr-bench.ja-prepare-command.subsets */
const SUBSETS = [
  { file: HANDWRITING, category: "handwriting-horizontal", direction: Option.some("horizontal") },
  { file: HANDWRITING, category: "handwriting-vertical", direction: Option.some("vertical") },
  { file: RECEIPT, category: "receipt-photo", direction: Option.none<string>() },
] as const;

/** @hime5 ocr-bench.ja-prepare-command.direction */
const Direction = Schema.String.pipe(Schema.NullOr, Schema.optional);

/** @hime5 ocr-bench.ja-prepare-command.polygon */
const Polygon = Schema.Struct({ direction: Direction, text: Schema.String });

/** @hime5 ocr-bench.ja-prepare-command.labels */
const Labels = Schema.Array(
  Schema.Struct({ image_id: Schema.String, polygons: Schema.Array(Polygon) }),
);

/** @hime5 ocr-bench.ja-prepare-command.manifest-schema */
const Manifest = Schema.fromJsonString(
  Schema.Array(Schema.Struct({ id: Schema.String, category: Schema.String, truth: Schema.String })),
  INDENT,
);

/** @hime5 ocr-bench.ja-prepare-command.image-rows */
const ImageRows = Schema.NonEmptyArray(
  Schema.Struct({ image: Schema.Struct({ bytes: Schema.Uint8Array }) }),
);

type Label = (typeof Labels.Type)[number];

type Subset = (typeof SUBSETS)[number];

/** @hime5 ocr-bench.ja-prepare-command.located */
type Located = Readonly<{ row: number; label: Label }>;

const directionOf = ({ polygons }: Label): Option.Option<Option.Option<string>> => {
  const directions = pipe(
    polygons,
    Arr.map(({ direction }) => Option.fromNullishOr(direction)),
    Arr.dedupe,
  );
  return pipe(
    Arr.head(directions),
    Option.filter(() => directions.length === ONE_DIRECTION),
  );
};

const fetched = Effect.fn("ocr-ja-bench.fetch")(function* fetched(file: string) {
  const client = yield* HttpClient.HttpClient;
  const response = yield* client
    .get(`https://huggingface.co/datasets/${REPOSITORY}/resolve/${REVISION}/${file}`)
    .pipe(Effect.flatMap(HttpClientResponse.filterStatusOk));
  const body = yield* response.arrayBuffer;
  return new Uint8Array(body);
});

const download = Effect.fn("ocr-ja-bench.download")(function* download(file: string) {
  const fs = yield* FileSystem.FileSystem;
  const target = `${DOWNLOADS}${REVISION}/${file}`;
  if (yield* fs.exists(target)) {
    return target;
  }
  yield* fs.makeDirectory(new URL(".", `file://${target}`).pathname, { recursive: true });
  yield* fetched(file).pipe(Effect.flatMap((body) => fs.writeFile(`${target}.tmp`, body)));
  yield* fs.rename(`${target}.tmp`, target);
  return target;
});

const openParquet = Effect.fn("ocr-ja-bench.open")(function* openParquet(path: string) {
  const fs = yield* FileSystem.FileSystem;
  const bytes = yield* fs.readFile(path);
  return Uint8Array.from(bytes).buffer;
});

const pngOf = (bytes: Uint8Array): Effect.Effect<Uint8Array> =>
  Effect.promise(() =>
    sharp(bytes)
      .rotate()
      .resize({
        width: LONG_EDGE,
        height: LONG_EDGE,
        fit: "inside",
        withoutEnlargement: true,
        kernel: "cubic",
      })
      .removeAlpha()
      .png({ compressionLevel: 9 })
      .toBuffer(),
  );

const byImageId = Order.mapInput(Order.Number, ({ label }: Located) => Number(label.image_id));

const picked = (labels: readonly Label[], { direction }: Subset): readonly Located[] => {
  const matching = pipe(
    labels,
    Arr.map((label, row): Located => ({ row, label })),
    Arr.filter(({ label }) =>
      pipe(
        directionOf(label),
        Option.exists((found) => Equal.equals(found, direction)),
      ),
    ),
  );
  return Arr.take(Arr.sort(matching, byImageId), PER_SUBSET);
};

const prepareSubset = Effect.fn("ocr-ja-bench.subset")(function* prepareSubset(subset: Subset) {
  const fs = yield* FileSystem.FileSystem;
  const file = yield* download(subset.file).pipe(Effect.flatMap(openParquet));
  const labels = yield* Effect.promise(() =>
    parquetReadObjects({ file, columns: ["image_id", "polygons"] }),
  ).pipe(Effect.flatMap(Schema.decodeUnknownEffect(Labels)));
  return yield* Effect.forEach(
    picked(labels, subset),
    ({ row, label }) =>
      Effect.gen(function* writeImage() {
        const id = `jawildtext-${subset.category}-${label.image_id}`;
        const [image] = yield* Effect.promise(() =>
          parquetReadObjects({
            file,
            columns: ["image"],
            rowStart: row,
            rowEnd: row + ONE_ROW,
            utf8: false,
          }),
        ).pipe(Effect.flatMap(Schema.decodeUnknownEffect(ImageRows)));
        const png = yield* pngOf(image.image.bytes);
        yield* fs.writeFile(`${IMAGES}${id}.png`, png);
        return {
          id,
          category: subset.category,
          truth: pipe(
            label.polygons,
            Arr.map(({ text }) => text),
            Arr.join("\n"),
          ),
        };
      }),
    ONE_AT_A_TIME,
  );
});

/** @hime5 ocr-bench.ja-prepare-command.prepare */
const prepare = Effect.gen(function* prepare() {
  const fs = yield* FileSystem.FileSystem;
  yield* fs.makeDirectory(IMAGES, { recursive: true });
  const pages = yield* Effect.forEach(SUBSETS, prepareSubset, ONE_AT_A_TIME);
  const manifest = yield* Schema.encodeEffect(Manifest)(Arr.flatten(pages));
  yield* fs.writeFileString(MANIFEST, `${manifest}\n`);
});

export const runJaPrepare = (): void => {
  runMain("ocr-bench-ja-prepare")(prepare);
};
