import { Layer } from "effect";
import { FetchHttpClient } from "effect/http";

import { ReadCounts } from "./read-counts.ts";
import { ReadStars } from "./read-stars.ts";
import { SetStar } from "./set-star.ts";

/** @stability experimental */
export const starsLayer = Layer.mergeAll(ReadStars.layer, ReadCounts.layer, SetStar.layer).pipe(
  Layer.provide(FetchHttpClient.layer),
);
