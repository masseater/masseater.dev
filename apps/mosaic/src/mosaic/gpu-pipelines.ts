import { Number as Num } from "effect";

import type { Gpu } from "./gpu-device.ts";
import { SHADER } from "./gpu-shader.ts";

/** @hime5 mosaic.gpu-pipelines.slot-bytes */
export const SLOT_BYTES = 256;

/** @hime5 mosaic.gpu-pipelines.max-draws */
export const MAX_DRAWS = 1024;

/** @hime5 mosaic.gpu-pipelines.frame-bytes */
const FRAME_BYTES = 64;

/** @hime5 mosaic.gpu-pipelines.frame-binding */
const FRAME_BINDING = 0;

/** @hime5 mosaic.gpu-pipelines.sampler-binding */
const SAMPLER_BINDING = 1;

/** @hime5 mosaic.gpu-pipelines.cells-binding */
const CELLS_BINDING = 2;

/** @hime5 mosaic.gpu-pipelines.draw-binding */
const DRAW_BINDING = 0;

/** @hime5 mosaic.gpu-pipelines.source-binding */
const SOURCE_BINDING = 1;

/** @hime5 mosaic.gpu-pipelines.start */
const START = 0;

/** @hime5 mosaic.gpu-pipelines.blend */
const BLEND: GPUBlendState = {
  color: { srcFactor: "one", dstFactor: "one-minus-src-alpha" },
  alpha: { srcFactor: "one", dstFactor: "one-minus-src-alpha" },
};

/** @hime5 mosaic.gpu-pipelines.pipelines */
export interface Pipelines {
  readonly quad: GPURenderPipeline;
  readonly intro: GPURenderPipeline;
  readonly outline: GPURenderPipeline;
  readonly frameGroup: (cells: GPUBuffer) => GPUBindGroup;
  readonly drawGroup: (texture: GPUTexture) => GPUBindGroup;
  readonly frameBuffer: GPUBuffer;
  readonly drawBuffer: GPUBuffer;
}

const bothStages = (): number => Num.sumAll([GPUShaderStage.VERTEX, GPUShaderStage.FRAGMENT]);

const frameLayoutOf = (device: GPUDevice): GPUBindGroupLayout =>
  device.createBindGroupLayout({
    entries: [
      { binding: FRAME_BINDING, visibility: bothStages(), buffer: { type: "uniform" } },
      {
        binding: SAMPLER_BINDING,
        visibility: GPUShaderStage.FRAGMENT,
        sampler: { type: "filtering" },
      },
      {
        binding: CELLS_BINDING,
        visibility: GPUShaderStage.VERTEX,
        buffer: { type: "read-only-storage" },
      },
    ],
  });

const drawLayoutOf = (device: GPUDevice): GPUBindGroupLayout =>
  device.createBindGroupLayout({
    entries: [
      {
        binding: DRAW_BINDING,
        visibility: bothStages(),
        buffer: { type: "uniform", hasDynamicOffset: true },
      },
      {
        binding: SOURCE_BINDING,
        visibility: GPUShaderStage.FRAGMENT,
        texture: { sampleType: "float" },
      },
    ],
  });

const pipelineOf =
  ({ device, format }: Gpu, layout: GPUPipelineLayout) =>
  (entries: Readonly<{ vertex: string; fragment: string }>): GPURenderPipeline => {
    const module = device.createShaderModule({ code: SHADER });
    return device.createRenderPipeline({
      layout,
      vertex: { module, entryPoint: entries.vertex },
      fragment: { module, entryPoint: entries.fragment, targets: [{ format, blend: BLEND }] },
      primitive: { topology: "triangle-list" },
    });
  };

const bufferOf = (device: GPUDevice, size: number): GPUBuffer =>
  device.createBuffer({
    size,
    usage: Num.sumAll([GPUBufferUsage.UNIFORM, GPUBufferUsage.COPY_DST]),
  });

export const createPipelines = (gpu: Gpu): Pipelines => {
  const { device } = gpu;
  const frameLayout = frameLayoutOf(device);
  const drawLayout = drawLayoutOf(device);
  const pipeline = pipelineOf(
    gpu,
    device.createPipelineLayout({ bindGroupLayouts: [frameLayout, drawLayout] }),
  );
  const frameBuffer = bufferOf(device, FRAME_BYTES);
  const drawBuffer = bufferOf(device, SLOT_BYTES * MAX_DRAWS);
  const sampler = device.createSampler({
    magFilter: "linear",
    minFilter: "linear",
    mipmapFilter: "linear",
  });
  return {
    quad: pipeline({ vertex: "vs_quad", fragment: "fs_image" }),
    intro: pipeline({ vertex: "vs_intro", fragment: "fs_image" }),
    outline: pipeline({ vertex: "vs_quad", fragment: "fs_outline" }),
    frameGroup: (cells) =>
      device.createBindGroup({
        layout: frameLayout,
        entries: [
          { binding: FRAME_BINDING, resource: { buffer: frameBuffer } },
          { binding: SAMPLER_BINDING, resource: sampler },
          { binding: CELLS_BINDING, resource: { buffer: cells } },
        ],
      }),
    drawGroup: (texture) =>
      device.createBindGroup({
        layout: drawLayout,
        entries: [
          { binding: DRAW_BINDING, resource: { buffer: drawBuffer, size: SLOT_BYTES } },
          { binding: SOURCE_BINDING, resource: texture.createView() },
        ],
      }),
    frameBuffer,
    drawBuffer,
  };
};

export const cellsBuffer = ({
  device,
  cells,
}: Readonly<{ device: GPUDevice; cells: readonly number[] }>): GPUBuffer => {
  const data = Uint32Array.from(cells);
  const buffer = device.createBuffer({
    size: Math.max(data.byteLength, Uint32Array.BYTES_PER_ELEMENT),
    usage: Num.sumAll([GPUBufferUsage.STORAGE, GPUBufferUsage.COPY_DST]),
  });
  device.queue.writeBuffer(buffer, START, data);
  return buffer;
};
