import { Array as Arr, Effect, Option, Record as Rec, pipe } from "effect";

import type { CameraStart, PanelParts, PanelView } from "#/control-panel/parts.ts";
import { LIVE_MODES, MODE } from "#/drive-avatar/index.ts";
import type { Mode } from "#/drive-avatar/index.ts";

import { Dom } from "./dom.ts";

/** @hime5 utsushimi.modes.mode-status */
const MODE_STATUS: Readonly<Record<string, string>> = {
  mouse: "マウスカーソルの方を向きます",
  demo: "ひとり芝居を、くり返し再生します（声は出ません）",
  manual: "向きや表情を、手で止めています（上の「動かし方」を押すと、戻ります）",
};

/** @hime5 utsushimi.modes.status */
const STATUS = {
  preparing: "カメラとモデルを準備中…",
  tracking: "カメラで追従中",
  failed: "カメラを開始できませんでした: ",
};

/** @hime5 utsushimi.modes.neutral */
const NEUTRAL = "通常";

const fail = (parts: PanelParts, view: PanelView, reason: string): void => {
  if (parts.director.mode === "camera") {
    parts.director.setMode(MODE.mouse);
  }
  view.status(`${STATUS.failed}${reason}`);
};

const settle =
  (parts: PanelParts, view: PanelView) =>
  (started: CameraStart): void => {
    if (started.state === "failed") {
      fail(parts, view, started.reason);
      return;
    }
    if (started.state === "ready" && parts.director.mode === "camera") {
      view.camera.style.display = "block";
      view.status(STATUS.tracking);
    }
  };

const startCamera = (parts: PanelParts, view: PanelView): void => {
  if (!parts.senses.cameraReady) {
    view.status(STATUS.preparing);
  }
  parts.senses.startCamera(view.camera).pipe(Effect.map(settle(parts, view)), Effect.runFork);
};

const mark = (root: ParentNode, mode: Mode): void => {
  for (const button of Dom.all(root, "#dirs button", HTMLElement)) {
    button.classList.remove("on");
  }
  for (const button of Dom.all(root, "#modes button", HTMLElement)) {
    button.classList.toggle("on", button.dataset["mode"] === mode);
  }
  document.body.classList.toggle("mode-camera", mode === MODE.camera);
  document.body.classList.toggle("mode-manual", mode === MODE.manual);
};

const show =
  (parts: PanelParts, view: PanelView) =>
  (mode: Mode): void => {
    mark(view.root, mode);
    if (mode === MODE.camera) {
      startCamera(parts, view);
      return;
    }
    view.camera.style.display = "none";
    view.status(
      pipe(
        Rec.get(MODE_STATUS, mode),
        Option.getOrElse(() => ""),
      ),
    );
  };

const wireButtons = (parts: PanelParts, root: ParentNode): void => {
  const { director } = parts;
  for (const button of Dom.all(root, "#modes button", HTMLElement)) {
    button.addEventListener("click", () => {
      const mode = pipe(
        LIVE_MODES,
        Arr.findFirst((live) => live === button.dataset["mode"]),
      );
      if (Option.contains(mode, "mouse")) {
        director.express(NEUTRAL);
      }
      for (const live of Option.toArray(mode)) {
        director.setMode(live);
      }
    });
  }
  const mirror = Dom.find(root, "#mirror", HTMLInputElement);
  mirror.addEventListener("change", () => {
    director.inputs.mirror(mirror.checked);
  });
};

const wire =
  (parts: PanelParts) =>
  (view: PanelView): void => {
    wireButtons(parts, view.root);
    parts.director.watchMode(show(parts, view));
  };

/** @hime5 utsushimi.modes.modes */
export const Modes = { wire };
