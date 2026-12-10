import { Equal, Option } from "effect";

import type { Scene, Step } from "#/mosaic/scene.ts";

/** @hime5 mosaic.viewer-store.viewer */
export type Viewer =
  | Readonly<{ status: "empty" }>
  | Readonly<{ status: "loading" }>
  | Readonly<{ status: "ready"; scene: Scene }>;

/** @hime5 mosaic.viewer-store.viewer-store */
export interface ViewerStore {
  readonly read: () => Viewer;
  readonly write: (viewer: Viewer) => void;
  readonly step: (step: Step) => void;
  readonly arrive: () => void;
}

/** @hime5 mosaic.viewer-store.viewer-snapshot */
export interface ViewerSnapshot {
  readonly status: Viewer["status"];
  readonly selection: Option.Option<number>;
  readonly arrived: boolean;
}

const selectionOf = (viewer: Viewer): Option.Option<number> => {
  if (viewer.status === "ready") {
    return viewer.scene.selection;
  }
  return Option.none();
};

const onScene =
  (step: Step) =>
  (viewer: Viewer): Viewer => {
    if (viewer.status === "ready") {
      return { status: "ready", scene: step(viewer.scene) };
    }
    return viewer;
  };

const sameSnapshot = (left: ViewerSnapshot, right: ViewerSnapshot): boolean =>
  left.status === right.status &&
  left.arrived === right.arrived &&
  Equal.equals(left.selection, right.selection);

export const createViewerStore = (changed: (snapshot: ViewerSnapshot) => void): ViewerStore => {
  const state = { viewer: { status: "empty" } as Viewer, arrived: false };
  const last = {
    snapshot: { status: "empty", selection: Option.none(), arrived: false } as ViewerSnapshot,
  };
  const publish = (): void => {
    const snapshot = {
      status: state.viewer.status,
      selection: selectionOf(state.viewer),
      arrived: state.arrived,
    };
    if (!sameSnapshot(snapshot, last.snapshot)) {
      last.snapshot = snapshot;
      changed(snapshot);
    }
  };
  return {
    read: () => state.viewer,
    write: (viewer): void => {
      state.viewer = viewer;
      state.arrived = false;
      publish();
    },
    step: (step): void => {
      state.viewer = onScene(step)(state.viewer);
      publish();
    },
    arrive: (): void => {
      state.arrived = true;
      publish();
    },
  };
};
