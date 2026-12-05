import {
  SECURITY_HEADERS_CREDENTIALLESS,
  contentSecurityPolicy,
} from "@r_masseater/masseater-utils/security-headers";
import { headerLines } from "@r_masseater/masseater-utils/security-headers/static";
import { Array as Arr, pipe } from "effect";

import { BASE_PATH } from "#/shared/config/index.ts";

const policy = contentSecurityPolicy({ script: [], style: [], image: ["https:"] });

export const pageHeaders = pipe(
  [
    `${BASE_PATH}/*`,
    ...headerLines(SECURITY_HEADERS_CREDENTIALLESS),
    `  Content-Security-Policy: ${policy}`,
    "",
  ],
  Arr.join("\n"),
);
