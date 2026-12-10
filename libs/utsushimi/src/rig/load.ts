import { Array as Arr, Effect, Option, Schema, pipe } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";

import { AvatarLoadError } from "#/rig/load-error.ts";
import { AvatarSpecSchema } from "#/rig/spec.ts";
import type { AvatarSpec, Layer } from "#/rig/spec.ts";

/** @hime5 utsushimi.load.picture */
export type Picture = HTMLImageElement | HTMLCanvasElement;

/** @hime5 utsushimi.load.avatar */
export interface Avatar {
  readonly name: string;
  readonly spec: AvatarSpec;
  readonly pictures: ReadonlyMap<string, Picture>;
}

/** @hime5 utsushimi.load.clipped */
const CLIPPED = [
  { layer: "カーディガン影R", base: "シャツ" },
  { layer: "カーディガン影L", base: "シャツ" },
] as const;

/** @hime5 utsushimi.load.origin */
const ORIGIN = 0;

const failure =
  (url: string) =>
  (cause: unknown): AvatarLoadError =>
    AvatarLoadError.make({ url, reason: String(cause) });

const fetchJson = (url: string): Effect.Effect<unknown, AvatarLoadError, HttpClient.HttpClient> =>
  Effect.gen(function* readJson() {
    const client = yield* HttpClient.HttpClient;
    const response = yield* pipe(
      client.get(url),
      Effect.flatMap(HttpClientResponse.filterStatusOk),
      Effect.mapError(failure(url)),
    );
    return yield* Effect.mapError(response.json, failure(url));
  });

const loadPicture = (url: string): Effect.Effect<HTMLImageElement, AvatarLoadError> =>
  Effect.callback<HTMLImageElement, AvatarLoadError>((resume) => {
    const image = new Image();
    image.addEventListener("load", () => {
      resume(Effect.succeed(image));
    });
    image.addEventListener("error", () => {
      resume(Effect.fail(AvatarLoadError.make({ url, reason: "the image did not load" })));
    });
    image.src = url;
  });

const bake = (
  layer: Layer,
  picture: Picture,
  base: { readonly layer: Layer; readonly picture: Picture },
): Picture => {
  const canvas = document.createElement("canvas");
  canvas.width = layer.width;
  canvas.height = layer.height;
  const context = canvas.getContext("2d");
  if (context === null) {
    return picture;
  }
  context.drawImage(picture, ORIGIN, ORIGIN);
  context.globalCompositeOperation = "destination-in";
  context.drawImage(base.picture, base.layer.left - layer.left, base.layer.top - layer.top);
  return canvas;
};

const layerNamed = (spec: AvatarSpec, name: string): Option.Option<Layer> =>
  pipe(
    spec.layers,
    Arr.findFirst((layer) => layer.name === name),
  );

const clipped = (
  spec: AvatarSpec,
  loaded: ReadonlyMap<string, Picture>,
): ReadonlyMap<string, Picture> => {
  const pictures = new Map(loaded);
  for (const { layer: name, base: baseName } of CLIPPED) {
    const found = Option.all({
      layer: layerNamed(spec, name),
      picture: Option.fromNullishOr(pictures.get(name)),
      baseLayer: layerNamed(spec, baseName),
      basePicture: Option.fromNullishOr(pictures.get(baseName)),
    });
    if (Option.isSome(found)) {
      const { layer, picture, baseLayer, basePicture } = found.value;
      pictures.set(name, bake(layer, picture, { layer: baseLayer, picture: basePicture }));
    }
  }
  return pictures;
};

/** @internal */
export const loadAvatar = Effect.fn("loadAvatar")(function* loadAvatar(source: {
  readonly assets: string;
  readonly name: string;
}) {
  const directory = `${source.assets}models/${source.name}`;
  const url = `${directory}/model.json`;
  const json = yield* fetchJson(url);
  const spec = yield* pipe(
    Schema.decodeUnknownEffect(AvatarSpecSchema)(json),
    Effect.mapError(failure(url)),
  );
  const loaded = yield* Effect.forEach(
    spec.layers,
    (layer) =>
      Effect.map(
        loadPicture(`${directory}/parts/${layer.src}`),
        (picture) => [layer.name, picture] as const,
      ),
    { concurrency: "unbounded" },
  );
  const avatar: Avatar = { name: source.name, spec, pictures: clipped(spec, new Map(loaded)) };
  return avatar;
});
