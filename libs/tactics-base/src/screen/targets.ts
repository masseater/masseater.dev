import { DepthTexture, LinearFilter, NearestFilter, WebGLRenderTarget } from "three";

/** @hime5 tactics-base.targets.targets */
export type Targets = Readonly<{
  color: WebGLRenderTarget;
  normal: WebGLRenderTarget;
  fine: WebGLRenderTarget;
  out: WebGLRenderTarget;
  width: number;
  height: number;
  scale: number;
}>;

/** @hime5 tactics-base.targets.target-pool */
export type TargetPool = Readonly<{
  take: (request: Readonly<{ tag: string; width: number; height: number }>) => Targets;
  dispose: () => void;
}>;

/** @hime5 tactics-base.targets.supersample */
const SUPERSAMPLE = { fine: 2, plain: 1, budget: 2_000_000 } as const;

/** @hime5 tactics-base.targets.pool-limit */
const POOL_LIMIT = 24;

/** @hime5 tactics-base.targets.crisp */
const CRISP = {
  minFilter: NearestFilter,
  magFilter: NearestFilter,
  generateMipmaps: false,
} as const;

/** @hime5 tactics-base.targets.smooth */
const SMOOTH = {
  minFilter: LinearFilter,
  magFilter: LinearFilter,
  generateMipmaps: false,
} as const;

const scaleFor = (width: number, height: number): number => {
  if (width * height <= SUPERSAMPLE.budget) {
    return SUPERSAMPLE.fine;
  }
  return SUPERSAMPLE.plain;
};

const make = (width: number, height: number): Targets => {
  const scale = scaleFor(width, height);
  const color = new WebGLRenderTarget(width * scale, height * scale, CRISP);
  color.depthTexture = new DepthTexture(width * scale, height * scale);
  return {
    color,
    normal: new WebGLRenderTarget(width * scale, height * scale, CRISP),
    fine: new WebGLRenderTarget(width * scale, height * scale, SMOOTH),
    out: new WebGLRenderTarget(width, height, CRISP),
    width,
    height,
    scale,
  };
};

const release = ({ color, normal, fine, out }: Targets): void => {
  color.dispose();
  normal.dispose();
  fine.dispose();
  out.dispose();
};

export const createTargetPool = (): TargetPool => {
  const pool = new Map<string, Targets>();
  const dispose = (): void => {
    for (const targets of pool.values()) {
      release(targets);
    }
    pool.clear();
  };
  return {
    take: ({ tag, width, height }): ReturnType<TargetPool["take"]> => {
      if (pool.size > POOL_LIMIT) {
        dispose();
      }
      return pool.getOrInsertComputed(`${tag}${width}x${height}`, () => make(width, height));
    },
    dispose,
  };
};
