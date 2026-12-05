import { headersFileFor } from "@r_masseater/masseater-utils/security-headers/static";

export const assetHeaders = headersFileFor(["/:app/assets/*"]);
