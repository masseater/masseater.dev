import { Number as Num } from "effect";

import { CELL_HEIGHT, CELL_WIDTH } from "./camera.ts";
import { planImages, planOutlines } from "./plan.ts";
import type { Outline, Source, Span } from "./plan.ts";
import type { Scene } from "./scene.ts";

/** @hime5 mosaic.render.origin */
const ORIGIN = 0;

/** @hime5 mosaic.render.identity */
const IDENTITY = 1;

/** @hime5 mosaic.render.no-skew */
const NO_SKEW = 0;

/** @hime5 mosaic.render.hidden */
const HIDDEN = 0;

/** @hime5 mosaic.render.landed */
const LANDED = 1;

/** @hime5 mosaic.render.fade-ms */
const FADE_MS = 600;

/** @hime5 mosaic.render.hover-color */
const HOVER_COLOR = "rgba(255, 255, 255, 0.95)";

/** @hime5 mosaic.render.draw */
const DRAW = "source-over";

/** @hime5 mosaic.render.frame */
export interface Frame extends Source {
  readonly context: CanvasRenderingContext2D;
  readonly now: number;
  readonly accent: string;
}

/** @hime5 mosaic.render.rect */
interface Rect {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

const spanRect = (scene: Scene, span: Span): Rect => {
  const { camera, ratio } = scene;
  const width = CELL_WIDTH * camera.scale;
  const height = CELL_HEIGHT * camera.scale;
  const left = Math.round((camera.left + span.col * width) * ratio);
  const top = Math.round((camera.top + span.row * height) * ratio);
  const right = Math.round((camera.left + (span.col + span.cols) * width) * ratio);
  const bottom = Math.round((camera.top + (span.row + span.rows) * height) * ratio);
  return { left, top, width: right - left, height: bottom - top };
};

const paint = (frame: Frame, image: HTMLImageElement, span: Span): void => {
  const rect = spanRect(frame.scene, span);
  frame.context.drawImage(image, rect.left, rect.top, rect.width, rect.height);
};

const revealed = (frame: Frame): number =>
  Num.clamp((frame.now - frame.scene.reveal) / FADE_MS, { minimum: HIDDEN, maximum: LANDED });

const drawMosaic = (frame: Frame): void => {
  frame.context.globalAlpha = revealed(frame);
  for (const item of planImages(frame)) {
    paint(frame, item.image, item.span);
  }
  frame.context.globalAlpha = LANDED;
};

const outline = (frame: Frame, { span, width, kind }: Outline): void => {
  const { context, scene } = frame;
  const rect = spanRect(scene, span);
  context.strokeStyle = frame.accent;
  if (kind === "hover") {
    context.strokeStyle = HOVER_COLOR;
  }
  context.lineWidth = width * scene.ratio;
  context.strokeRect(rect.left, rect.top, rect.width, rect.height);
};

const clear = (context: CanvasRenderingContext2D): void => {
  context.setTransform(IDENTITY, NO_SKEW, NO_SKEW, IDENTITY, ORIGIN, ORIGIN);
  context.globalAlpha = LANDED;
  context.globalCompositeOperation = DRAW;
  context.clearRect(ORIGIN, ORIGIN, context.canvas.width, context.canvas.height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
};

export const drawScene = (frame: Frame): void => {
  clear(frame.context);
  drawMosaic(frame);
  for (const item of planOutlines(frame.scene)) {
    outline(frame, item);
  }
};

export const isFading =
  (now: number) =>
  (scene: Scene): boolean =>
    now < scene.reveal + FADE_MS;
