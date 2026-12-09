import type { Panel } from "#/interview/index.ts";

/** @hime5 kikite.notes.note */
export type Note = Readonly<{
  key: Extract<Panel, "points" | "open">;
  label: string;
  empty: string;
}>;

/** @hime5 kikite.notes.points */
export const POINTS: Note = { key: "points", label: "整理", empty: "話した内容をここにまとめます" };

/** @hime5 kikite.notes.open */
export const OPEN: Note = { key: "open", label: "気になること", empty: "" };
