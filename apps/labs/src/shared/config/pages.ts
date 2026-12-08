/** @hime5 labs.pages.pages */
export const PAGES = ["satsuei-lab", "split-pad", "pod-rattle", "utsushimi"] as const;

/** @hime5 labs.pages.assets-dir */
export const ASSETS_DIR = "labs-assets";

/** @hime5 labs.pages.page-script-sources */
export const PAGE_SCRIPT_SOURCES: Readonly<Record<string, readonly string[]>> = {
  "pod-rattle": ["blob:"],
  utsushimi: ["'wasm-unsafe-eval'"],
};

/** @hime5 labs.pages.page-permissions */
export const PAGE_PERMISSIONS: Readonly<Record<string, string>> = {
  utsushimi: "camera=(self), geolocation=(), microphone=(self), payment=(), usb=()",
};
