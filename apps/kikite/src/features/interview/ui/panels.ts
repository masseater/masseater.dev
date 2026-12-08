import type { Panel } from "#/shared/interview/index.ts";

export type PanelLabel = Readonly<{ id: Panel; label: string }>;

/** @hime5 kikite.panels.panels */
export const PANELS: readonly PanelLabel[] = [
  { id: "points", label: "整理" },
  { id: "open", label: "気になること" },
  { id: "leads", label: "調べたこと" },
  { id: "transcript", label: "文字起こし" },
];
