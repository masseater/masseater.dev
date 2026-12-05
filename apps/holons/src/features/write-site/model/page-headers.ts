import {
  SECURITY_HEADERS_CREDENTIALLESS,
  contentSecurityPolicy,
} from "@r_masseater/masseater-utils/security-headers";
import {
  headerLines,
  inlineScriptHashes,
  inlineStyleHashes,
} from "@r_masseater/masseater-utils/security-headers/static";
import { Array as Arr, Effect, pipe } from "effect";

import { BASE_PATH, FONT_ORIGIN, FONT_STYLESHEET_ORIGIN } from "#/shared/config/index.ts";

export const pageHeaders = Effect.fn("holons.page-headers")(function* pageHeaders(html: string) {
  const script = yield* inlineScriptHashes(html);
  const style = yield* inlineStyleHashes(html);
  const policy = contentSecurityPolicy({
    script,
    style: [...style, FONT_STYLESHEET_ORIGIN],
    font: [FONT_ORIGIN],
    styleAttr: true,
  });
  return pipe(
    [
      `${BASE_PATH}/*`,
      ...headerLines(SECURITY_HEADERS_CREDENTIALLESS),
      `  Content-Security-Policy: ${policy}`,
      "",
    ],
    Arr.join("\n"),
  );
});
