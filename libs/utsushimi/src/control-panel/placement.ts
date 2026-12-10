import { Option } from "effect";

import { HALF, TWO } from "#/consts.ts";
import type { PanelParts } from "#/control-panel/parts.ts";
import { Screen } from "#/keep-settings/index.ts";
import { Num } from "#/num.ts";

import { Dom } from "./dom.ts";

/** @hime5 utsushimi.placement.wheel */
const WHEEL = 0.0012;

/** @hime5 utsushimi.placement.left */
const LEFT = 0;

/** @hime5 utsushimi.placement.point */
interface Point {
  readonly x: number;
  readonly y: number;
}

const unitOf = (parts: PanelParts): number => (TWO * parts.view.values.half) / innerHeight;

const save = (parts: PanelParts): void => {
  if (!parts.query.fixedView) {
    Screen.saveView(parts.keys, parts.view);
  }
};

const zoom =
  (parts: PanelParts) =>
  (event: WheelEvent): void => {
    event.preventDefault();
    const { view } = parts;
    const offset = { x: event.clientX - innerWidth * HALF, y: event.clientY - innerHeight * HALF };
    const before = unitOf(parts);
    const world = { x: view.values.cx + offset.x * before, y: view.values.cy + offset.y * before };
    view.set(
      "half",
      Num.clamp(
        view.values.half * Math.exp(event.deltaY * WHEEL),
        Screen.HALF.min,
        Screen.HALF.max,
      ),
    );
    const after = unitOf(parts);
    view.set("cx", world.x - offset.x * after);
    view.set("cy", world.y - offset.y * after);
    save(parts);
  };

const reset = (parts: PanelParts) => (): void => {
  const { view } = parts;
  view.set("cx", view.defaults.cx);
  view.set("cy", view.defaults.cy);
  view.set("half", view.defaults.half);
  save(parts);
};

const wireDrag = (parts: PanelParts, canvas: HTMLCanvasElement): void => {
  let drag = Option.none<Point>();
  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== LEFT) {
      return;
    }
    drag = Option.some({ x: event.clientX, y: event.clientY });
    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = "grabbing";
  });
  canvas.addEventListener("pointermove", (event) => {
    for (const from of Option.toArray(drag)) {
      const unit = unitOf(parts);
      parts.view.set("cx", parts.view.values.cx - (event.clientX - from.x) * unit);
      parts.view.set("cy", parts.view.values.cy - (event.clientY - from.y) * unit);
      drag = Option.some({ x: event.clientX, y: event.clientY });
    }
  });
  const end = (): void => {
    if (Option.isSome(drag)) {
      drag = Option.none();
      canvas.style.cursor = "grab";
      save(parts);
    }
  };
  canvas.addEventListener("pointerup", end);
  canvas.addEventListener("pointercancel", end);
};

const wire =
  (parts: PanelParts) =>
  (root: ParentNode): void => {
    const { canvas } = parts;
    canvas.style.cursor = "grab";
    canvas.style.touchAction = "none";
    wireDrag(parts, canvas);
    canvas.addEventListener("wheel", zoom(parts), { passive: false });
    canvas.addEventListener("dblclick", reset(parts));
    Dom.find(root, "#viewreset", HTMLElement).addEventListener("click", reset(parts));
  };

/** @hime5 utsushimi.placement.placement */
export const Placement = { wire };
