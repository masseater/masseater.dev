import { Candidates, PublishedMosaic, assignVariants, manifestPath } from "@thumb-mosaic/mosaic";
import { Effect } from "effect";
import type { HttpClient } from "effect/http";

import type { FileUnavailable } from "#/shared/mosaic/api/file-unavailable.ts";
import { jsonFile } from "#/shared/mosaic/api/json-file.ts";
import { candidatesPath } from "#/shared/mosaic/api/paths.ts";
import type { CandidateList, Mosaic } from "#/shared/mosaic/api/paths.ts";
import type { Visit } from "#/shared/mosaic/lib/files.ts";

/** @stability experimental */
export type Loading<Value> = Effect.Effect<Value, FileUnavailable, HttpClient.HttpClient>;

const manifestFile = jsonFile({ span: "mosaic.manifest", schema: PublishedMosaic });
const candidatesFile = jsonFile({ span: "mosaic.candidates", schema: Candidates });

const loadMosaic = (slug: string): Loading<Mosaic> => manifestFile(manifestPath(slug));

const loadCandidates = ({ slug, mosaic }: Omit<Visit, "seed" | "choice">): Loading<CandidateList> =>
  candidatesFile(candidatesPath({ slug, mosaic }));

/** @stability experimental */
export const loadVisit = ({
  slug,
  seed,
}: Readonly<{ slug: string; seed: number }>): Loading<Visit> =>
  Effect.gen(function* visit() {
    const mosaic = yield* loadMosaic(slug);
    const candidates = yield* loadCandidates({ slug, mosaic });
    const choice = yield* assignVariants({ candidates, seed });
    return { slug, seed, choice, mosaic };
  });
