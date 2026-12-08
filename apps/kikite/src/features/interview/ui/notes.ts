import type { Panel } from "#/shared/interview/index.ts";

export type Note = Readonly<{
  key: Extract<Panel, "points" | "open">;
  label: string;
  empty: string;
}>;

/** @hime5 kikite.notes.points */
export const POINTS: Note = { key: "points", label: "整理", empty: "話した内容をここにまとめます" };

/** @hime5 kikite.notes.open */
export const OPEN: Note = { key: "open", label: "気になること", empty: "" };
