import type { AnalyticsEngineDataset, R2Bucket } from "@cloudflare/workers-types";
import type { AnalyticsEngineDatasetLike } from "@r_masseater/workers-otel/analytics-engine";

import type { ObjectStore } from "#/cache-store.ts";

/** @internal */
export const objectStoreOf = (raw: R2Bucket): ObjectStore => ({
  get: (key, options) => raw.get(key, options),
  put: (key, value) => raw.put(key, value),
  delete: (keys) => raw.delete([...keys]),
});

/** @internal */
export const datasetOf = (raw: AnalyticsEngineDataset): AnalyticsEngineDatasetLike => ({
  writeDataPoint: ({ blobs, doubles, indexes }): void => {
    raw.writeDataPoint({ blobs: [...blobs], doubles: [...doubles], indexes: [...indexes] });
  },
});
