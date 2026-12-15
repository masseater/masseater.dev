import { Access, Query, withHttpClient } from "@masseater.dev/plover";
import { Tiles } from "@thumb-mosaic/mosaic";
import { Schema } from "effect";

import { FileUnavailable } from "./file-unavailable.ts";
import { jsonFile } from "./json-file.ts";

/** @stability experimental */
export const tilesFile = jsonFile({ span: "mosaic.tiles", schema: Tiles });

/** @hime5 mosaic.load-tiles.most-tiles */
const MOST_TILES = 100_000;

/** @stability experimental */
export class LoadTiles extends Query.Service<LoadTiles>()({
  access: Access.public,
  args: { path: Schema.String },
  success: Tiles,
  maxItems: MOST_TILES,
  error: FileUnavailable,
  staleTime: "Infinity",
}) {}

/**
 * @hime5 mosaic.load-tiles.load-tiles-layer
 * @stability experimental
 */
export const loadTilesLayer = LoadTiles.toLayer(
  withHttpClient(({ path }: Readonly<{ path: string }>) => tilesFile(path)),
);
