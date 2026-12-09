import { Option } from "effect";
import {
  BasicShadowMap,
  ColorManagement,
  LinearSRGBColorSpace,
  MeshNormalMaterial,
  WebGLRenderer,
} from "three";
import type { Scene, Texture } from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

import { DETAIL_LAYER } from "#/layers.ts";

import { createCaptionWriter } from "./caption.ts";
import type { CaptionWriter } from "./caption.ts";
import { copier } from "./copier.ts";
import type { Copier } from "./copier.ts";
import { lensOf } from "./lens.ts";
import type { Lens, SceneCamera } from "./lens.ts";
import { createOverlay } from "./overlay.ts";
import type { Overlay, OverlayUniforms } from "./overlay.ts";
import { createPost, setLook } from "./post.ts";
import type { Look, Post, PostUniforms } from "./post.ts";
import { createTargetPool } from "./targets.ts";
import type { TargetPool, Targets } from "./targets.ts";

/** @hime5 tactics-base.screen.backdrop */
const BACKDROP = { color: 0x12_13_19, opaque: 1, clear: 0 } as const;

/** @hime5 tactics-base.screen.unit-ratio */
const UNIT_RATIO = 1;

/** @hime5 tactics-base.screen.shot */
export type Shot = Readonly<{
  scene: Scene;
  camera: SceneCamera;
  width: number;
  height: number;
  tag: string;
}>;

/** @hime5 tactics-base.screen.exposure */
export type Exposure = Readonly<{ targets: Targets; lens: Lens }>;

/** @hime5 tactics-base.screen.screen */
export type Screen = Readonly<{
  renderer: WebGLRenderer;
  post: PostUniforms;
  overlay: OverlayUniforms;
  caption: CaptionWriter;
  shoot: (shot: Shot) => Exposure;
  cutout: (shot: Shot, look: Look) => Texture;
  develop: (exposure: Exposure, look: Look) => void;
  stamp: (exposure: Exposure) => void;
  show: (exposure: Exposure, zoom: number) => void;
  dispose: () => void;
}>;

const rendererFor = (canvas: HTMLCanvasElement): WebGLRenderer => {
  ColorManagement.enabled = false;
  const renderer = new WebGLRenderer({ canvas, antialias: false });
  renderer.outputColorSpace = LinearSRGBColorSpace;
  renderer.setPixelRatio(UNIT_RATIO);
  renderer.setClearColor(BACKDROP.color, BACKDROP.opaque);
  renderer.autoClear = false;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = BasicShadowMap;
  renderer.shadowMap.autoUpdate = false;
  return renderer;
};

/** @hime5 tactics-base.screen.kit */
type Kit = Readonly<{
  renderer: WebGLRenderer;
  pool: TargetPool;
  post: Post;
  overlay: Overlay;
  caption: CaptionWriter;
  postQuad: FullScreenQuad;
  overlayQuad: FullScreenQuad;
  copy: Copier;
  normals: MeshNormalMaterial;
  canvasTarget: ReturnType<WebGLRenderer["getRenderTarget"]>;
}>;

const kitFor = (renderer: WebGLRenderer): Kit => {
  const post = createPost();
  const overlay = createOverlay();
  const caption = createCaptionWriter();
  overlay.uniforms.tText.value = caption.texture;
  overlay.uniforms.txS.value.set(caption.size.width, caption.size.height);
  return {
    renderer,
    pool: createTargetPool(),
    post,
    overlay,
    caption,
    postQuad: new FullScreenQuad(post.material),
    overlayQuad: new FullScreenQuad(overlay.material),
    copy: copier(),
    normals: new MeshNormalMaterial(),
    canvasTarget: renderer.getRenderTarget(),
  };
};

const pass = (kit: Kit, target: Targets["color"], { scene, camera }: Shot): void => {
  kit.renderer.setRenderTarget(target);
  kit.renderer.clear();
  kit.renderer.render(scene, camera);
};

const shoot =
  (kit: Kit) =>
  (shot: Shot): Exposure => {
    const targets = kit.pool.take(shot);
    const plain = shot.scene.overrideMaterial;
    shot.camera.layers.enable(DETAIL_LAYER);
    pass(kit, targets.color, shot);
    shot.camera.layers.disable(DETAIL_LAYER);
    shot.scene.overrideMaterial = kit.normals;
    pass(kit, targets.normal, shot);
    shot.scene.overrideMaterial = plain;
    kit.renderer.setRenderTarget(kit.canvasTarget);
    return { targets, lens: lensOf(shot.camera) };
  };

const develop =
  (kit: Kit) =>
  ({ targets, lens }: Exposure, look: Look): void => {
    setLook(kit.post.uniforms, { targets, lens, look });
    kit.renderer.setRenderTarget(targets.fine);
    kit.postQuad.render(kit.renderer);
    kit.copy.source.value = targets.fine.texture;
    kit.renderer.setRenderTarget(targets.out);
    kit.copy.quad.render(kit.renderer);
    kit.renderer.setRenderTarget(kit.canvasTarget);
  };

const cutout =
  (kit: Kit) =>
  (shot: Shot, look: Look): Texture => {
    kit.renderer.setClearColor(BACKDROP.clear, BACKDROP.clear);
    const exposure = shoot(kit)(shot);
    develop(kit)(exposure, look);
    kit.renderer.setClearColor(BACKDROP.color, BACKDROP.opaque);
    return exposure.targets.out.texture;
  };

const stamp =
  (kit: Kit) =>
  ({ targets }: Exposure): void => {
    kit.renderer.setRenderTarget(targets.out);
    kit.overlayQuad.render(kit.renderer);
    kit.renderer.setRenderTarget(kit.canvasTarget);
  };

const show =
  (kit: Kit) =>
  ({ targets }: Exposure, zoom: number): void => {
    kit.renderer.setSize(targets.width * zoom, targets.height * zoom, false);
    kit.copy.source.value = targets.out.texture;
    kit.copy.quad.render(kit.renderer);
  };

const build = (renderer: WebGLRenderer): Screen => {
  const kit = kitFor(renderer);
  return {
    renderer,
    post: kit.post.uniforms,
    overlay: kit.overlay.uniforms,
    caption: kit.caption,
    shoot: shoot(kit),
    develop: develop(kit),
    cutout: cutout(kit),
    stamp: stamp(kit),
    show: show(kit),
    dispose: (): void => {
      kit.pool.dispose();
      renderer.dispose();
    },
  };
};

export const createScreen = (canvas: HTMLCanvasElement): Option.Option<Screen> =>
  Option.map(Option.liftThrowable(rendererFor)(canvas), build);
