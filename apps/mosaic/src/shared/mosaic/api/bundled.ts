import { PublishedMosaic, manifestPath } from "@thumb-mosaic/mosaic";
import { Option, Record, Schema } from "effect";

import type { Mosaic } from "./paths.ts";

/** @hime5 mosaic.bundled.public */
const PUBLIC = "../../../../public";

const decodeMosaic = Schema.decodeUnknownOption(PublishedMosaic);

export const bundledMosaic = (slug: string): Option.Option<Mosaic> => {
  if (!import.meta.env.SSR) {
    return Option.none();
  }
  const manifests = import.meta.glob<unknown>("../../../../public/files/*/manifest.json", {
    eager: true,
    import: "default",
  });
  return Option.flatMap(Record.get(manifests, `${PUBLIC}/${manifestPath(slug)}`), decodeMosaic);
};
