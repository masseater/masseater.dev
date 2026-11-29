import { Candidates, PublishedMosaic, manifestPath, slugPath } from "@thumb-mosaic/mosaic";
import { Option, Record, Schema } from "effect";

import type { CandidateList, Mosaic } from "./paths.ts";

const PUBLIC = "../../../../public";

const decodeMosaic = Schema.decodeUnknownOption(PublishedMosaic);
const decodeCandidates = Schema.decodeUnknownOption(Candidates);

const bundledFile = <Value>({
  files,
  path,
  decode,
}: Readonly<{
  files: Readonly<Record<string, unknown>>;
  path: string;
  decode: (input: unknown) => Option.Option<Value>;
}>): Option.Option<Value> => Option.flatMap(Record.get(files, `${PUBLIC}/${path}`), decode);

export const bundledMosaic = (slug: string): Option.Option<Mosaic> => {
  if (!import.meta.env.SSR) {
    return Option.none();
  }
  return bundledFile({
    files: import.meta.glob<unknown>("../../../../public/files/*/manifest.json", {
      eager: true,
      import: "default",
    }),
    path: manifestPath(slug),
    decode: decodeMosaic,
  });
};

export const bundledCandidates = (slug: string, mosaic: Mosaic): Option.Option<CandidateList> => {
  if (!import.meta.env.SSR) {
    return Option.none();
  }
  return bundledFile({
    files: import.meta.glob<unknown>("../../../../public/files/*/candidates.json", {
      eager: true,
      import: "default",
    }),
    path: `${slugPath(slug)}/${mosaic.candidates}`,
    decode: decodeCandidates,
  });
};
