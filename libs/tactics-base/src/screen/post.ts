import { Array as Arr, Option } from "effect";
import { Color, ShaderMaterial, Texture, Uniform, Vector2, Vector3, Vector4 } from "three";
import type { IUniform } from "three";

import NOISE from "#/screen/shaders/noise.glsl?raw";
import FRAGMENT from "#/screen/shaders/post.frag?raw";
import VERTEX from "#/screen/shaders/quad.vert?raw";

import type { Lens } from "./lens.ts";
import type { Targets } from "./targets.ts";

/** @hime5 tactics-base.post.fog */
export type Fog = Readonly<{
  near: number;
  far: number;
  strength: number;
  planar: boolean;
  origin: Vector2;
  heading: Vector2;
}>;

/** @hime5 tactics-base.post.glow */
export type Glow = Readonly<{
  dim: number;
  center: Vector3;
  reach: number;
  age: number;
  accent: string;
  rings: boolean;
  hover: Option.Option<Readonly<{ center: Vector3; reach: number }>>;
}>;

/** @hime5 tactics-base.post.outdoors */
export type Outdoors = Readonly<{
  fog: Fog;
  clouds: boolean;
  sun: Option.Option<Readonly<{ direction: Vector3; color: string }>>;
  glow: Glow;
}>;

/** @hime5 tactics-base.post.look */
export type Look = Readonly<{
  threshold: number;
  highlight: number;
  reference: number;
  outdoors: Option.Option<Outdoors>;
}>;

/** @hime5 tactics-base.post.off */
const OFF = 0;

/** @hime5 tactics-base.post.on */
const ON = 1;

/** @hime5 tactics-base.post.bands */
const BANDS = 5;

/** @hime5 tactics-base.post.power */
const POWER = 2;

const flag = (on: boolean): number => {
  if (on) {
    return ON;
  }
  return OFF;
};

export class PostValues {
  readonly [name: string]: IUniform;
  public readonly tColor = new Uniform(new Texture());
  public readonly tDepth = new Uniform(new Texture());
  public readonly tNormal = new Uniform(new Texture());
  public readonly res = new Uniform(new Vector2());
  public readonly ss = new Uniform(ON);
  public readonly cnear = new Uniform(ON);
  public readonly cfar = new Uniform(ON);
  public readonly ortho = new Uniform(OFF);
  public readonly thr = new Uniform(OFF);
  public readonly eps = new Uniform(OFF);
  public readonly zref = new Uniform(ON);
  public readonly uScene = new Uniform(OFF);
  public readonly hl = new Uniform(ON);
  public readonly time = new Uniform(OFF);
  public readonly stars = new Uniform(OFF);
  public readonly halfW = new Uniform(ON);
  public readonly halfH = new Uniform(ON);
  public readonly camPos = new Uniform(new Vector3());
  public readonly camRight = new Uniform(new Vector3());
  public readonly camUp = new Uniform(new Vector3());
  public readonly camFwd = new Uniform(new Vector3());
  public readonly sky = new Uniform(Arr.makeBy(BANDS, () => new Color()));
  public readonly cloudTint = new Uniform(new Vector3());
  public readonly cloud = new Uniform(ON);
  public readonly fog = new Uniform(new Vector4());
  public readonly fogP = new Uniform(new Vector2());
  public readonly fogD = new Uniform(new Vector2());
  public readonly sunDir = new Uniform(new Vector3());
  public readonly sunCol = new Uniform(new Color());
  public readonly sunOn = new Uniform(OFF);
  public readonly dim = new Uniform(OFF);
  public readonly foc = new Uniform(new Vector3());
  public readonly focN = new Uniform(ON);
  public readonly focT = new Uniform(OFF);
  public readonly acc = new Uniform(new Color());
  public readonly rings = new Uniform(OFF);
  public readonly hov = new Uniform(new Vector4());
  public readonly hovN = new Uniform(ON);
}

/** @hime5 tactics-base.post.post-uniforms */
export type PostUniforms = PostValues;

/** @hime5 tactics-base.post.post */
export type Post = Readonly<{ material: ShaderMaterial; uniforms: PostUniforms }>;

export const createPost = (): Post => {
  const values = new PostValues();
  const material = new ShaderMaterial({
    uniforms: values,
    vertexShader: VERTEX,
    fragmentShader: `${NOISE}\n${FRAGMENT}`,
    depthTest: false,
    depthWrite: false,
  });
  return { material, uniforms: values };
};

const edgeEpsilon = (lens: Lens, look: Look): number => {
  const depth = lens.far - lens.near;
  if (lens.flat) {
    return look.threshold / depth;
  }
  return (look.threshold * lens.near * lens.far) / depth / look.reference ** POWER;
};

const setLens = (values: PostUniforms, lens: Lens): void => {
  values.camPos.value.copy(lens.position);
  values.camRight.value.copy(lens.right);
  values.camUp.value.copy(lens.up);
  values.camFwd.value.copy(lens.forward);
  values.halfW.value = lens.halfWidth;
  values.halfH.value = lens.halfHeight;
  values.cnear.value = lens.near;
  values.cfar.value = lens.far;
  values.ortho.value = flag(lens.flat);
};

const setTargets = (values: PostUniforms, targets: Targets): void => {
  values.tColor.value = targets.color.texture;
  values.tDepth.value = targets.color.depthTexture ?? targets.color.texture;
  values.tNormal.value = targets.normal.texture;
  values.res.value.set(targets.width, targets.height);
  values.ss.value = targets.scale;
};

const setHover = (values: PostUniforms, hover: Glow["hover"]): void => {
  values.hov.value.setW(OFF);
  if (Option.isSome(hover)) {
    const { center, reach } = hover.value;
    values.hov.value.set(center.x, center.z, center.y, ON);
    values.hovN.value = reach;
  }
};

const setGlow = (values: PostUniforms, glow: Glow): void => {
  values.dim.value = glow.dim;
  values.foc.value.set(glow.center.x, glow.center.z, glow.center.y);
  values.focN.value = glow.reach;
  values.focT.value = glow.age;
  values.acc.value.set(glow.accent);
  values.rings.value = flag(glow.rings);
  setHover(values, glow.hover);
};

const setSun = (values: PostUniforms, sun: Outdoors["sun"]): void => {
  values.sunOn.value = flag(Option.isSome(sun));
  if (Option.isSome(sun)) {
    values.sunDir.value.copy(sun.value.direction);
    values.sunCol.value.set(sun.value.color);
  }
};

const setOutdoors = (values: PostUniforms, outdoors: Outdoors): void => {
  const { fog } = outdoors;
  values.fog.value.set(fog.near, fog.far, fog.strength, flag(fog.planar));
  values.fogP.value.copy(fog.origin);
  values.fogD.value.copy(fog.heading);
  values.cloud.value = flag(outdoors.clouds);
  setSun(values, outdoors.sun);
  setGlow(values, outdoors.glow);
};

const setEdges = (values: PostUniforms, lens: Lens, look: Look): void => {
  values.thr.value = look.threshold;
  values.zref.value = look.reference;
  values.eps.value = edgeEpsilon(lens, look);
  values.hl.value = look.highlight;
};

export const setLook = (
  values: PostUniforms,
  { targets, lens, look }: Readonly<{ targets: Targets; lens: Lens; look: Look }>,
): void => {
  setLens(values, lens);
  setTargets(values, targets);
  setEdges(values, lens, look);
  values.uScene.value = flag(Option.isSome(look.outdoors));
  values.dim.value = OFF;
  values.hov.value.setW(OFF);
  if (Option.isSome(look.outdoors)) {
    setOutdoors(values, look.outdoors.value);
  }
};
