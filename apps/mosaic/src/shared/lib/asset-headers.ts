import { headersFileFor } from "@r_masseater/masseater-utils/security-headers/static";
import { FILES_DIR } from "@thumb-mosaic/mosaic";

import { BASE_PATH } from "#/shared/config/index.ts";

export const ASSET_HEADERS = headersFileFor([`${BASE_PATH}/${FILES_DIR}/:slug/:version/*`])({
  documentHeaders: {},
  pages: [],
});
