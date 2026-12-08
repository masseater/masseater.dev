import {
  SECURITY_HEADERS_CREDENTIALLESS,
  contentSecurityPolicy,
} from "@r_masseater/workers-otel/security-headers";
import { headerLines } from "@r_masseater/workers-otel/security-headers/static";
import { Array as Arr, pipe } from "effect";

import { BASE_PATH } from "#/shared/config/index.ts";

/** @hime5 sashi.page-headers.policy */
const policy = contentSecurityPolicy({ script: [], style: [], image: ["https:"] });

/** @hime5 sashi.page-headers.page-headers */
export const pageHeaders = pipe(
  [
    `${BASE_PATH}/*`,
    ...headerLines(SECURITY_HEADERS_CREDENTIALLESS),
    `  Content-Security-Policy: ${policy}`,
    "",
  ],
  Arr.join("\n"),
);
