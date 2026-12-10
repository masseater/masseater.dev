import type { AnyPlayback } from "#/preview-audio/index.ts";
import { layerCount, seamsOf, totalBars } from "#/project/index.ts";
import type { Project, Seam, Work } from "#/project/index.ts";
import type { Library } from "#/song/index.ts";
import type { AnySelection, Markup, TimelineModel } from "#/timeline/model/index.ts";

/**
 * @stability experimental
 * @hime5 nembrook.timeline.ui.board.sheet
 */
export interface Sheet {
  readonly html: Markup;
  readonly library: Library;
  readonly work: Work;
  readonly project: Project;
  readonly model: TimelineModel;
  readonly selection: AnySelection;
  readonly playback: AnyPlayback;
}

/**
 * @stability experimental
 * @hime5 nembrook.timeline.ui.board
 */
export interface Board extends Sheet {
  readonly bpm: number;
  readonly seams: readonly Seam[];
  readonly layers: number;
  readonly total: number;
}

/** @stability experimental */
export const boardOf = (sheet: Sheet): Board => ({
  ...sheet,
  bpm: sheet.project.bpm,
  seams: seamsOf(sheet.work.blocks),
  layers: layerCount({ project: sheet.project, blocks: sheet.work.blocks }),
  total: totalBars(sheet.work.blocks),
});
