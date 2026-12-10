import {
  Color,
  MathUtils,
  ShaderMaterial,
  Texture,
  Uniform,
  Vector2,
  Vector3,
  Vector4,
} from "three";
import type { IUniform } from "three";

import NOISE from "#/screen/shaders/noise.glsl?raw";
import FRAGMENT from "#/screen/shaders/overlay.frag?raw";
import VERTEX from "#/screen/shaders/quad.vert?raw";

/** @hime5 tactics-base.screen.overlay.off */
const OFF = 0;

/** @hime5 tactics-base.screen.overlay.hidden */
const HIDDEN = -1;

/** @hime5 tactics-base.screen.overlay.row-slant */
const ROW_SLANT = 0.45;

/** @hime5 tactics-base.screen.overlay.cell */
const CELL = 14;

/** @hime5 tactics-base.screen.overlay.far */
const FAR = 100;

/** @hime5 tactics-base.screen.overlay.ink */
const INK = "#0c0d11";

export class OverlayValues {
  readonly [name: string]: IUniform;
  public readonly res = new Uniform(new Vector2());
  public readonly time = new Uniform(OFF);
  public readonly acc = new Uniform(new Color());
  public readonly ink = new Uniform(new Color(INK));
  public readonly tBust = new Uniform(new Texture());
  public readonly tText = new Uniform(new Texture());
  public readonly txS = new Uniform(new Vector2());
  public readonly splash = new Uniform(OFF);
  public readonly rowK = new Uniform(ROW_SLANT);
  public readonly bustR = new Uniform(new Vector4());
  public readonly bustF = new Uniform(OFF);
  public readonly hexB = new Uniform(new Vector4());
  public readonly txtOn = new Uniform(OFF);
  public readonly txtTop = new Uniform(OFF);
  public readonly txt = new Uniform(new Vector3());
  public readonly txtN = new Uniform(new Vector3());
  public readonly txtB = new Uniform(new Vector2());
  public readonly plate = new Uniform(new Vector4());
  public readonly brk = new Uniform(new Vector4());
  public readonly brkP = new Uniform(new Vector3(OFF, OFF, HIDDEN));
  public readonly panel = new Uniform(new Vector4());
  public readonly win = new Uniform(new Vector4());
  public readonly ln = new Uniform(new Vector4());
  public readonly lnP = new Uniform(OFF);
  public readonly mon = new Uniform(OFF);
  public readonly lbx = new Uniform(OFF);
  public readonly spd = new Uniform(OFF);
  public readonly fl = new Uniform(OFF);
  public readonly wipe = new Uniform(new Vector4());
  public readonly wKind = new Uniform(OFF);
  public readonly wCell = new Uniform(CELL);
  public readonly wMax = new Uniform(FAR);
}

/** @hime5 tactics-base.overlay.overlay-uniforms */
export type OverlayUniforms = OverlayValues;

/** @hime5 tactics-base.overlay.overlay */
export type Overlay = Readonly<{ material: ShaderMaterial; uniforms: OverlayUniforms }>;

/** @hime5 tactics-base.overlay.board */
export type Board = Readonly<{ width: number; height: number; wide: boolean; dot: number }>;

/** @hime5 tactics-base.screen.overlay.wipe-cell */
const WIPE_CELL = { wide: 21, tall: 17 } as const;

const cellOf = (board: Board): number => {
  if (board.wide) {
    return WIPE_CELL.wide;
  }
  return WIPE_CELL.tall;
};

export const clearOverlay = (values: OverlayUniforms, board: Board, time: number): void => {
  const { bustR, hexB, plate, panel, win, wipe } = values;
  const { splash, txtOn, txtTop, lnP, mon, lbx, spd, fl, wKind } = values;
  values.res.value.set(board.width, board.height);
  values.time.value = time;
  values.wCell.value = cellOf(board);
  values.brkP.value.set(OFF, OFF, HIDDEN);
  for (const box of [bustR, hexB, plate, panel, win, wipe]) {
    box.value.set(OFF, OFF, OFF, OFF);
  }
  for (const level of [splash, txtOn, txtTop, lnP, mon, lbx, spd, fl, wKind]) {
    level.value = OFF;
  }
};

/** @hime5 tactics-base.overlay.wipe */
export type Wipe = Readonly<{
  progress: number;
  inverted: boolean;
  x: number;
  y: number;
  kind: number;
}>;

/** @hime5 tactics-base.screen.overlay.on */
const ON = 1;

const flagOf = (on: boolean): number => {
  if (on) {
    return ON;
  }
  return OFF;
};

export const setWipe = (values: OverlayUniforms, board: Board, wipe: Wipe): void => {
  const across = Math.max(wipe.x, board.width - wipe.x);
  const up = Math.max(wipe.y, board.height - wipe.y);
  values.wipe.value.set(
    MathUtils.clamp(wipe.progress, OFF, ON),
    flagOf(wipe.inverted),
    wipe.x,
    wipe.y,
  );
  values.wKind.value = wipe.kind;
  values.wMax.value = Math.hypot(across, up) + values.wCell.value;
};

export const createOverlay = (): Overlay => {
  const values = new OverlayValues();
  const material = new ShaderMaterial({
    uniforms: values,
    vertexShader: VERTEX,
    fragmentShader: `${NOISE}\n${FRAGMENT}`,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  return { material, uniforms: values };
};
