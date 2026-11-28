import { BACKDROP_STYLE_HASH } from "@masseater.dev/ui/backdrop-palette";
import {
  WEB_ANALYTICS_BEACON,
  WEB_ANALYTICS_REPORT_ORIGIN,
} from "@masseater.dev/web-ui/web-analytics";
import { Array as Arr, Boolean as Bool, pipe } from "effect";

const WEB_ANALYTICS_SCRIPT_ORIGIN = new URL(WEB_ANALYTICS_BEACON.src).origin;

const OPENROUTER_ORIGIN = "https://openrouter.ai";

const NPM_CDN = "https://cdn.jsdelivr.net/npm/";

const TESSERACT_VERSION = "7.0.0";

const OCR_SCRIPTS = [
  `${NPM_CDN}tesseract.js@v${TESSERACT_VERSION}/dist/`,
  `${NPM_CDN}tesseract.js-core@v${TESSERACT_VERSION}/`,
] as const;

const OCR_LANGUAGE_DATA = `${NPM_CDN}@tesseract.js-data/`;

const BLOB_WORKERS = ["worker-src 'self' blob:"] as const;

const CLIENT_COMPUTE = {
  scriptKeywords: ["'wasm-unsafe-eval'"],
  scriptOrigins: OCR_SCRIPTS,
  connect: [OPENROUTER_ORIGIN, OCR_LANGUAGE_DATA],
} as const;

const NO_CLIENT_COMPUTE = {
  scriptKeywords: [],
  scriptOrigins: [],
  connect: [],
} as const;

export const contentSecurityPolicy = ({
  scriptHashes,
  clientCompute,
  blobWorkers,
  connectOrigins,
}: Readonly<{
  scriptHashes: readonly string[];
  clientCompute: boolean;
  blobWorkers: boolean;
  connectOrigins: readonly string[];
}>): string => {
  const extra = Bool.match(clientCompute, {
    onFalse: () => NO_CLIENT_COMPUTE,
    onTrue: () => CLIENT_COMPUTE,
  });
  return pipe(
    [
      "default-src 'self'",
      Arr.join(
        [
          "script-src 'self'",
          ...extra.scriptKeywords,
          WEB_ANALYTICS_SCRIPT_ORIGIN,
          ...extra.scriptOrigins,
          ...scriptHashes,
        ],
        " ",
      ),
      ...Bool.match(Bool.or(clientCompute, blobWorkers), {
        onFalse: () => [],
        onTrue: () => BLOB_WORKERS,
      }),
      `style-src 'self' ${BACKDROP_STYLE_HASH}`,
      "style-src-attr 'unsafe-inline'",
      "img-src 'self' data: blob:",
      Arr.join(
        ["connect-src 'self'", WEB_ANALYTICS_REPORT_ORIGIN, ...extra.connect, ...connectOrigins],
        " ",
      ),
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ],
    Arr.join("; "),
  );
};
