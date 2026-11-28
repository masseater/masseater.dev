export const PAGES = ["satsuei-lab", "split-pad", "pod-rattle", "utsushimi"] as const;

export const ASSETS_DIR = "labs-assets";

export const PAGE_SCRIPT_SOURCES: Readonly<Record<string, readonly string[]>> = {
  "pod-rattle": ["blob:"],
  utsushimi: ["'wasm-unsafe-eval'"],
};

export const PAGE_PERMISSIONS: Readonly<Record<string, string>> = {
  utsushimi: "camera=(self), geolocation=(), microphone=(self), payment=(), usb=()",
};
