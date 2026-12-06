import { contentSecurityPolicy as policyOf } from "@r_masseater/masseater-utils/security-headers";
import { BACKDROP_STYLE_HASH } from "@r_masseater/masseater-utils/ui/backdrop-palette";
import { Boolean as Bool } from "effect";

const OPENROUTER_ORIGIN = "https://openrouter.ai";

const NPM_CDN = "https://cdn.jsdelivr.net/npm/";

const TESSERACT_VERSION = "7.0.0";

const OCR_SCRIPTS = [
  `${NPM_CDN}tesseract.js@v${TESSERACT_VERSION}/dist/`,
  `${NPM_CDN}tesseract.js-core@v${TESSERACT_VERSION}/`,
] as const;

const OCR_LANGUAGE_DATA = `${NPM_CDN}@tesseract.js-data/`;

const BLOB_WORKERS = ["blob:"] as const;

const CLIENT_COMPUTE = {
  script: ["'wasm-unsafe-eval'", ...OCR_SCRIPTS],
  connect: [OPENROUTER_ORIGIN, OCR_LANGUAGE_DATA],
} as const;

const NO_CLIENT_COMPUTE = { script: [], connect: [] } as const;

export const contentSecurityPolicy = ({
  scriptHashes,
  clientCompute,
  blobWorkers,
}: Readonly<{
  scriptHashes: readonly string[];
  clientCompute: boolean;
  blobWorkers: boolean;
}>): string => {
  const extra = Bool.match(clientCompute, {
    onFalse: () => NO_CLIENT_COMPUTE,
    onTrue: () => CLIENT_COMPUTE,
  });
  return policyOf({
    script: [...extra.script, ...scriptHashes],
    style: [BACKDROP_STYLE_HASH],
    styleAttr: true,
    image: ["blob:"],
    connect: extra.connect,
    ...Bool.match(Bool.or(clientCompute, blobWorkers), {
      onFalse: () => ({}),
      onTrue: () => ({ worker: BLOB_WORKERS }),
    }),
  });
};
