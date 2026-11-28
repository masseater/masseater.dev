import { headersFileFor } from "security-headers/static";

export const assetHeaders = headersFileFor(["/:app/assets/*"]);

export const rootAssetHeaders = headersFileFor(["/assets/*"]);
