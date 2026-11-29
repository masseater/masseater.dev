import { layerCount, seamsOf, totalBars } from "#/entities/project/index.ts";
import type { Project, Seam, Work } from "#/entities/project/index.ts";
import type { Library } from "#/entities/song/index.ts";
import type { AnyPlayback } from "#/features/preview-audio/index.ts";
import type { AnySelection, Markup, TimelineModel } from "#/pages/timeline/model/messages.ts";

/** @stability experimental */
export interface Sheet {
  readonly html: Markup;
  readonly library: Library;
  readonly work: Work;
  readonly project: Project;
  readonly model: TimelineModel;
  readonly selection: AnySelection;
  readonly playback: AnyPlayback;
}

/** @stability experimental */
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
