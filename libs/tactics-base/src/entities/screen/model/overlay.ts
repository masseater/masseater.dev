import { Color, ShaderMaterial, Texture, Uniform, Vector2, Vector3, Vector4 } from "three";
import type { IUniform } from "three";

import NOISE from "#/entities/screen/shaders/noise.glsl?raw";
import FRAGMENT from "#/entities/screen/shaders/overlay.frag?raw";
import VERTEX from "#/entities/screen/shaders/quad.vert?raw";

const OFF = 0;
const HIDDEN = -1;
const ROW_SLANT = 0.45;
const CELL = 14;
const FAR = 100;
const INK = "#0c0d11";

class OverlayValues {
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

export type OverlayUniforms = OverlayValues;

export type Overlay = Readonly<{ material: ShaderMaterial; uniforms: OverlayUniforms }>;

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

const clearShapes = (values: OverlayUniforms): void => {
  values.bustR.value.setScalar(OFF);
  values.hexB.value.setScalar(OFF);
  values.plate.value.setScalar(OFF);
  values.brkP.value.set(OFF, OFF, HIDDEN);
  values.panel.value.setScalar(OFF);
  values.win.value.setScalar(OFF);
  values.wipe.value.setScalar(OFF);
};

export const clearOverlay = (values: OverlayUniforms): void => {
  clearShapes(values);
  values.splash.value = OFF;
  values.txtOn.value = OFF;
  values.txtTop.value = OFF;
  values.lnP.value = OFF;
  values.mon.value = OFF;
  values.lbx.value = OFF;
  values.spd.value = OFF;
  values.fl.value = OFF;
  values.wKind.value = OFF;
};
