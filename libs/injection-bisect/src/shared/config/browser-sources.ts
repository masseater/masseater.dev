import tesseract from "tesseract.js/package.json" with { type: "json" };

const NPM_CDN = "https://cdn.jsdelivr.net/npm/";

/**
 * The sources a page must allow in its Content Security Policy to run injection-bisect in the browser: the WebAssembly engines and the OCR worker that tesseract.js loads from jsDelivr, its language data, and OpenRouter.
 *
 * @msch browser-sources
 */
export const BROWSER_SOURCES = {
  script: [
    "'wasm-unsafe-eval'",
    `${NPM_CDN}tesseract.js@v${tesseract.version}/dist/`,
    `${NPM_CDN}tesseract.js-core@v${tesseract.version}/`,
  ],
  worker: ["blob:"],
  connect: ["https://openrouter.ai", `${NPM_CDN}@tesseract.js-data/`],
} as const;
