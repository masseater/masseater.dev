import { ONE, TWO, ZERO } from "#/consts.ts";

import { Grid } from "./grid.ts";
import type { Rect } from "./grid.ts";
import { Mesh } from "./mesh.ts";
import type { MeshData } from "./mesh.ts";
import { setUpProgram } from "./program.ts";
import type { Uniforms } from "./program.ts";
import { NONE } from "./selectors.ts";
import type { Selector } from "./selectors.ts";
import { Targets } from "./targets.ts";
import type { Target } from "./targets.ts";
import { UNBOUND_TARGET, UNBOUND_TEXTURE } from "./unbound.ts";

/** @hime5 utsushimi.renderer.view */
export interface View {
  readonly cx: number;
  readonly cy: number;
  readonly half: number;
}

/** @hime5 utsushimi.renderer.grid-mesh */
export interface GridMesh {
  readonly mesh: Mesh;
  readonly rest: Float32Array;
  readonly vertices: number;
}

/** @hime5 utsushimi.renderer.selection */
export interface Selection {
  readonly first: Selector;
  readonly second: Selector;
  readonly alpha: number;
}

/** @hime5 utsushimi.renderer.tint */
export type Tint = readonly [number, number, number];

/** @hime5 utsushimi.renderer.mode */
const MODE = { normal: 0, multiply: 1, mask: 2 };

/** @hime5 utsushimi.renderer.slot */
const SLOT = { texture: 0, mask: 1 };

/** @hime5 utsushimi.renderer.invisible */
const INVISIBLE = 0.003;

/** @hime5 utsushimi.renderer.level */
const LEVEL = 0;

/** @hime5 utsushimi.renderer.quad */
const QUAD = {
  positions: [-ONE, ONE, ONE, ONE, -ONE, -ONE, ONE, -ONE],
  uvs: [ZERO, ZERO, ONE, ZERO, ZERO, ONE, ONE, ONE],
  indices: [ZERO, ONE, TWO, ONE, TWO + ONE, TWO],
};

/** @hime5 utsushimi.renderer.screen */
const SCREEN: View = { cx: ZERO, cy: ZERO, half: ONE };

/** @hime5 utsushimi.renderer.no-tint */
const NO_TINT: Tint = [ONE, ONE, ONE];

const screenQuad = (): MeshData => ({
  positions: Float32Array.from(QUAD.positions),
  uvs: Float32Array.from(QUAD.uvs),
  indices: Uint16Array.from(QUAD.indices),
});

const setUp = (gl: WebGL2RenderingContext): Uniforms => {
  const uniforms = setUpProgram(gl);
  gl.uniform3fv(uniforms.tint, NO_TINT);
  gl.uniform1i(uniforms.texture, SLOT.texture);
  gl.uniform1i(uniforms.mask, SLOT.mask);
  gl.enable(gl.BLEND);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  return uniforms;
};

export class Renderer {
  public readonly gl: WebGL2RenderingContext;
  readonly #canvas: HTMLCanvasElement;
  readonly #uniforms: Uniforms;
  readonly #mask: Target;
  readonly #layer: Target;
  readonly #screen: Mesh;
  #view: View = SCREEN;

  public constructor(canvas: HTMLCanvasElement) {
    const gl = Targets.contextOf(canvas);
    this.gl = gl;
    this.#canvas = canvas;
    this.#uniforms = setUp(gl);
    this.#mask = Targets.create(gl);
    this.#layer = Targets.create(gl);
    this.#screen = new Mesh(gl, screenQuad());
  }

  public texture(source: TexImageSource): WebGLTexture {
    const { gl } = this;
    const texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, LEVEL, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    Targets.clampTexture(gl, gl.LINEAR_MIPMAP_LINEAR);
    return texture;
  }

  public mesh(data: MeshData): Mesh {
    return new Mesh(this.gl, data);
  }

  public grid(rect: Rect, cell: number): GridMesh {
    const data = Grid.data(rect, cell);
    return { mesh: this.mesh(data), rest: data.rest, vertices: data.rest.length / TWO };
  }

  public upload(mesh: Mesh): void {
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, mesh.positionBuffer);
    this.gl.bufferSubData(this.gl.ARRAY_BUFFER, ZERO, mesh.positions);
  }

  public resize(): void {
    const size = Targets.windowPixels();
    if (this.#canvas.width === size.width && this.#canvas.height === size.height) {
      return;
    }
    this.#canvas.width = size.width;
    this.#canvas.height = size.height;
    Targets.allocate(this.gl, this.#mask, size);
    Targets.allocate(this.gl, this.#layer, size);
    this.gl.bindFramebuffer(this.gl.FRAMEBUFFER, UNBOUND_TARGET);
  }

  public setView(view: View): void {
    this.#view = view;
    const aspect = this.#canvas.width / this.#canvas.height;
    this.gl.uniform4f(
      this.#uniforms.view,
      view.cx,
      view.cy,
      ONE / (view.half * aspect),
      ONE / view.half,
    );
  }

  public select(first: Selector, second: Selector): void {
    this.gl.uniform4fv(this.#uniforms.select, first);
    this.gl.uniform4fv(this.#uniforms.selectAlso, second);
  }

  public blend(multiply: boolean): void {
    const { gl } = this;
    if (multiply) {
      gl.uniform1i(this.#uniforms.mode, MODE.multiply);
      gl.blendFuncSeparate(gl.DST_COLOR, gl.ZERO, gl.ZERO, gl.ONE);
      return;
    }
    gl.uniform1i(this.#uniforms.mode, MODE.normal);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  public tint(color: Tint): void {
    this.gl.uniform3fv(this.#uniforms.tint, color);
  }

  public untint(): void {
    this.gl.uniform3fv(this.#uniforms.tint, NO_TINT);
  }

  public draw(mesh: Mesh, texture: WebGLTexture, alpha: number): void {
    if (alpha <= INVISIBLE) {
      return;
    }
    const { gl } = this;
    gl.uniform1f(this.#uniforms.alpha, alpha);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, ZERO);
  }

  public layer(drawing: () => void, selection: Selection): void {
    const { gl } = this;
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.#layer.framebuffer);
    gl.clearColor(ZERO, ZERO, ZERO, ZERO);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform1i(this.#uniforms.mode, MODE.normal);
    gl.blendFunc(gl.ONE, gl.ONE);
    this.select(NONE, NONE);
    drawing();
    gl.bindFramebuffer(gl.FRAMEBUFFER, UNBOUND_TARGET);
    this.#compose(selection);
  }

  public beginMask(view: View): void {
    const { gl } = this;
    gl.viewport(ZERO, ZERO, this.#canvas.width, this.#canvas.height);
    this.setView(view);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, UNBOUND_TEXTURE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.#mask.framebuffer);
    gl.colorMask(true, true, true, true);
    gl.clearColor(ZERO, ZERO, ZERO, ZERO);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.#maskBlend();
  }

  public maskChannel(channel: Selector, draw: () => void): void {
    const [red, green, blue, alpha] = channel;
    this.gl.colorMask(red > ZERO, green > ZERO, blue > ZERO, alpha > ZERO);
    draw();
  }

  public endMask(): void {
    const { gl } = this;
    gl.colorMask(true, true, true, true);
    gl.blendEquation(gl.FUNC_ADD);
    gl.bindFramebuffer(gl.FRAMEBUFFER, UNBOUND_TARGET);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.#mask.texture);
    gl.clear(gl.COLOR_BUFFER_BIT);
  }

  #maskBlend(): void {
    const { gl } = this;
    gl.uniform1i(this.#uniforms.mode, MODE.mask);
    gl.blendFunc(gl.ONE, gl.ONE);
    gl.blendEquation(gl.MAX);
  }

  #compose(selection: Selection): void {
    const view = this.#view;
    this.blend(false);
    this.select(selection.first, selection.second);
    this.gl.uniform4f(this.#uniforms.view, ZERO, ZERO, ONE, ONE);
    this.draw(this.#screen, this.#layer.texture, selection.alpha);
    this.setView(view);
  }
}
