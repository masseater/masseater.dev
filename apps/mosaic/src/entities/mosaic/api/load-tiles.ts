import { Query } from "@effect/ui";
import { withHttpClient } from "@masseater.dev/effect-ui";
import { Tiles } from "@thumb-mosaic/mosaic";
import { Schema } from "effect";

import { FileUnavailable } from "./file-unavailable.ts";
import { jsonFile } from "./json-file.ts";

/** @stability experimental */
export const tilesFile = jsonFile({ span: "mosaic.tiles", schema: Tiles });

/** @stability experimental */
export class LoadTiles extends Query.Service<LoadTiles>()("mosaic/LoadTiles", {
  args: { path: Schema.String },
  success: Tiles,
  error: FileUnavailable,
  staleTime: "Infinity",
}) {
  public static readonly layer = this.toLayer(
    withHttpClient(({ path }: Readonly<{ path: string }>) => tilesFile(path)),
  );
}
