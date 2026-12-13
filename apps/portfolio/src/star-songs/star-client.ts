import { Layer } from "effect";
import { FetchHttpClient } from "effect/http";

import { readCountsLayer } from "./read-counts.ts";
import { readStarsLayer } from "./read-stars.ts";
import { setStarLayer } from "./set-star.ts";

/**
 * @hime5 portfolio.star-client.stars-layer
 * @stability experimental
 */
export const starsLayer = Layer.mergeAll(readStarsLayer, readCountsLayer, setStarLayer).pipe(
  Layer.provide(FetchHttpClient.layer),
);
