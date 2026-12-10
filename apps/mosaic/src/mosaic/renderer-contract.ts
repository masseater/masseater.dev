import type { Effect } from "effect";

import type { Scene } from "./scene.ts";
import type { Sprites } from "./sprites.ts";

/** @hime5 mosaic.renderer-contract.render-frame */
export interface RenderFrame {
  readonly scene: Scene;
  readonly sprites: Sprites;
  readonly now: number;
}

/** @hime5 mosaic.renderer-contract.renderer */
export interface Renderer {
  readonly draw: (frame: RenderFrame) => void;
  readonly animating: (now: number) => (scene: Scene) => boolean;
  readonly prepare: (sprites: Sprites) => Effect.Effect<void>;
}

/** @hime5 mosaic.renderer-contract.target */
export interface Target {
  readonly canvas: HTMLCanvasElement;
  readonly cells: readonly number[];
  readonly onReady: () => void;
  readonly signal: AbortSignal;
}
