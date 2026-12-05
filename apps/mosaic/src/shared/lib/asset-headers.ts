import { headersFileFor } from "@r_masseater/masseater-utils/security-headers/static";
import { FILES_DIR } from "@thumb-mosaic/mosaic";

import { BASE_PATH } from "#/shared/config/index.ts";

export const assetHeaders = headersFileFor([
  `${BASE_PATH}/assets/*`,
  `${BASE_PATH}/${FILES_DIR}/:slug/:version/*`,
]);

export const ASSET_HEADERS = assetHeaders({ documentHeaders: {}, pages: [] });
