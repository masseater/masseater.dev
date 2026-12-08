import { headersFileFor } from "@r_masseater/workers-otel/security-headers/static";
import { FILES_DIR } from "@thumb-mosaic/mosaic";

import { BASE_PATH } from "#/shared/config/index.ts";

/** @hime5 mosaic.asset-headers.asset-headers */
export const ASSET_HEADERS = headersFileFor([`${BASE_PATH}/${FILES_DIR}/:slug/:version/*`])({
  documentHeaders: {},
  pages: [],
});
