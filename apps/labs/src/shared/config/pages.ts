export const PAGES = ["satsuei-lab", "split-pad", "pod-rattle"] as const;

export const ASSETS_DIR = "labs-assets";

export const PAGE_SCRIPT_SOURCES: Readonly<Record<string, readonly string[]>> = {
  "pod-rattle": ["blob:"],
};
