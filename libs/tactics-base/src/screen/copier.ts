import { ShaderMaterial, Texture, Uniform } from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";

import COPY from "#/screen/shaders/copy.frag?raw";
import VERTEX from "#/screen/shaders/quad.vert?raw";

/** @hime5 tactics-base.copier.copier */
export type Copier = Readonly<{ quad: FullScreenQuad; source: Uniform<Texture> }>;

export const copier = (): Copier => {
  const source = new Uniform(new Texture());
  const material = new ShaderMaterial({
    uniforms: { source },
    vertexShader: VERTEX,
    fragmentShader: COPY,
    depthTest: false,
    depthWrite: false,
  });
  return { quad: new FullScreenQuad(material), source };
};
