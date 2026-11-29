import { clearOverlay } from "#/entities/screen/index.ts";
import type { Screen } from "#/entities/screen/index.ts";
import { createPad } from "#/entities/terrain/index.ts";
import {
  createBand,
  createCloseUp,
  createPortraits,
  createStudio,
  createWindow,
} from "#/features/brief-target/index.ts";
import type { Placement } from "#/features/brief-target/index.ts";
import { drawTitles } from "#/features/leave-base/index.ts";

import type { Focus } from "./focus.ts";
import { drawOpening } from "./opening.ts";
import { reelOf } from "./reel.ts";
import type { Slate } from "./reel.ts";
import type { Set } from "./set.ts";

export type Sheet = Slate & Readonly<{ focus: Focus }>;

export type Stagehands = Readonly<{
  screen: Screen;
  set: Set;
  place: (placement: Placement) => void;
}>;

const HIDDEN: Placement = { status: "hidden" };

export const createOverlay = ({ screen, set, place }: Stagehands): ((sheet: Sheet) => boolean) => {
  const studio = createStudio(screen, createPad(set.paints.gradient));
  const portraits = createPortraits(studio, set.paints);
  const band = createBand(screen, portraits.standing);
  const pane = createWindow(screen, createCloseUp(studio, set.paints));
  const brief = ({ focus, board, moment }: Sheet): Placement => {
    if (focus.status !== "selected") {
      return HIDDEN;
    }
    if (focus.target.form === "unit") {
      return { status: "band", ...band({ sitter: focus.target, board, moment }) };
    }
    return {
      status: "window",
      ...pane({ fixture: focus.target, board, moment, camera: set.camera }),
    };
  };
  const title = ({ focus, board, moment }: Sheet): boolean => {
    if (focus.status === "opening") {
      return drawOpening(screen, board, moment.age);
    }
    if (focus.status !== "leaving" && focus.status !== "left") {
      return false;
    }
    drawTitles(screen, reelOf(focus, { board, moment }, portraits.flying));
    return true;
  };
  return (sheet) => {
    clearOverlay(screen.overlay, sheet.board, sheet.moment.time);
    const placement = brief(sheet);
    place(placement);
    return title(sheet) || placement.status !== "hidden";
  };
};
