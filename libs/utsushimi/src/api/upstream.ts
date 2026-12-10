import { layer as nodeServices } from "@effect/platform-node/NodeServices";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Layer,
  ManagedRuntime,
  Path,
  Schedule,
  Schema,
  pipe,
} from "effect";
import { FetchHttpClient, HttpClient } from "effect/http";

import {
  FACE_LANDMARKER_URL,
  FETCH_CONCURRENCY,
  LICENSE_FILES,
  MODEL_NAMES,
  rawUrl,
  SCRIPT_FILES,
} from "#/config/index.ts";

/** @hime5 utsushimi.upstream.model-layers */
const ModelLayers = Schema.Struct({ layers: Schema.Array(Schema.Struct({ src: Schema.String })) });

/** @hime5 utsushimi.upstream.model-concurrency */
const MODEL_CONCURRENCY = 2;

/** @hime5 utsushimi.upstream.face-landmarker-file */
const FACE_LANDMARKER_FILE = "face_landmarker.task";

/** @hime5 utsushimi.upstream.download-retries */
const DOWNLOAD_RETRIES = 4;

const download = Effect.fn("download")(function* download(url: string, destination: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const exists = yield* fs.exists(destination);
  if (!exists) {
    const client = yield* HttpClient.HttpClient;
    const response = yield* pipe(
      client,
      HttpClient.filterStatusOk,
      HttpClient.retryTransient({
        retryOn: "errors-and-responses",
        schedule: Schedule.exponential("1 second"),
        times: DOWNLOAD_RETRIES,
      }),
    ).get(url);
    const bytes = yield* response.arrayBuffer;
    yield* fs.makeDirectory(path.dirname(destination), { recursive: true });
    yield* fs.writeFile(destination, new Uint8Array(bytes));
  }
});

const modelParts = Effect.fn("modelParts")(function* modelParts(directory: string, name: string) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  yield* download(
    rawUrl(`models/${name}/model.json`),
    path.join(directory, "models", name, "model.json"),
  );
  const text = yield* fs.readFileString(path.join(directory, "models", name, "model.json"));
  const { layers } = yield* Schema.decodeEffect(Schema.fromJsonString(ModelLayers))(text);
  return pipe(
    layers,
    Arr.map(({ src }) => `models/${name}/parts/${src}`),
  );
});

const fetchUpstream = Effect.fn("fetchUpstream")(function* fetchUpstream(directory: string) {
  const path = yield* Path.Path;
  const parts = yield* Effect.forEach(MODEL_NAMES, (name) => modelParts(directory, name), {
    concurrency: MODEL_CONCURRENCY,
  });
  const files = [...SCRIPT_FILES, ...LICENSE_FILES, ...Arr.flatten(parts)];
  yield* Effect.forEach(files, (file) => download(rawUrl(file), path.join(directory, file)), {
    concurrency: FETCH_CONCURRENCY,
  });
  yield* download(FACE_LANDMARKER_URL, path.join(directory, FACE_LANDMARKER_FILE));
  return directory;
});

/** @hime5 utsushimi.upstream.runtime */
export const runtime = ManagedRuntime.make(Layer.mergeAll(nodeServices, FetchHttpClient.layer));

export const ensureUpstream = (directory: string): Promise<string> =>
  runtime.runPromise(fetchUpstream(directory));
