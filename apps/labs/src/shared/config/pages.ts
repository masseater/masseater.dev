export const PAGES = [
  "satsuei-lab",
  "split-pad",
  "pod-rattle",
  "nikogori/okitara-saiteita",
  "nikogori/hikari-no-henji",
  "nikogori/mada-atatakai",
  "nikogori/mada-atatakai-v2",
  "utsushimi",
] as const;

export const ASSETS_DIR = "labs-assets";

export const PAGE_SCRIPT_SOURCES: Readonly<Record<string, readonly string[]>> = {
  "pod-rattle": ["blob:"],
  utsushimi: ["'wasm-unsafe-eval'"],
};

export const PAGE_PERMISSIONS: Readonly<Record<string, string>> = {
  utsushimi: "camera=(self), geolocation=(), microphone=(self), payment=(), usb=()",
};
