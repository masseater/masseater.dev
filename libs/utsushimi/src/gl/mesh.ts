/** @hime5 utsushimi.mesh.components */
const COMPONENTS = 2;

/** @hime5 utsushimi.mesh.position-slot */
const POSITION_SLOT = 0;

/** @hime5 utsushimi.mesh.uv-slot */
const UV_SLOT = 1;

/** @hime5 utsushimi.mesh.no-stride */
const NO_STRIDE = 0;

/** @hime5 utsushimi.mesh.no-offset */
const NO_OFFSET = 0;

/** @hime5 utsushimi.mesh.mesh-data */
export interface MeshData {
  readonly positions: Float32Array;
  readonly uvs: Float32Array;
  readonly indices: Uint16Array;
}

const attribute = (gl: WebGL2RenderingContext, slot: number, data: Float32Array): WebGLBuffer => {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(slot);
  gl.vertexAttribPointer(slot, COMPONENTS, gl.FLOAT, false, NO_STRIDE, NO_OFFSET);
  return buffer;
};

const elements = (gl: WebGL2RenderingContext, indices: Uint16Array): WebGLBuffer => {
  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.DYNAMIC_DRAW);
  return buffer;
};

export class Mesh {
  public readonly vao: WebGLVertexArrayObject;
  public readonly positionBuffer: WebGLBuffer;
  public readonly uvBuffer: WebGLBuffer;
  public readonly indexBuffer: WebGLBuffer;
  public readonly positions: Float32Array;
  public readonly uvs: Float32Array;
  public readonly indices: Uint16Array;
  public readonly count: number;

  public constructor(gl: WebGL2RenderingContext, data: MeshData) {
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    this.positionBuffer = attribute(gl, POSITION_SLOT, data.positions);
    this.uvBuffer = attribute(gl, UV_SLOT, data.uvs);
    this.indexBuffer = elements(gl, data.indices);
    this.positions = data.positions;
    this.uvs = data.uvs;
    this.indices = data.indices;
    this.count = data.indices.length;
  }
}
