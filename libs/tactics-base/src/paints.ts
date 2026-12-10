import { DataTexture, MeshBasicMaterial, MeshToonMaterial, NearestFilter, RedFormat } from "three";

/** @hime5 tactics-base.paints.paints */
export type Paints = Readonly<{
  gradient: DataTexture;
  toon: MeshToonMaterial;
  glow: MeshBasicMaterial;
  flame: MeshBasicMaterial;
  window: MeshBasicMaterial;
}>;

/** @hime5 tactics-base.paints.shades */
const SHADES = { dark: 70, mid: 150, lit: 255, count: 3, rows: 1 } as const;

const gradientOf = (): DataTexture => {
  const steps = Uint8Array.of(SHADES.dark, SHADES.mid, SHADES.lit);
  const gradient = new DataTexture(steps, SHADES.count, SHADES.rows, RedFormat);
  gradient.minFilter = NearestFilter;
  gradient.magFilter = NearestFilter;
  gradient.generateMipmaps = false;
  gradient.needsUpdate = true;
  return gradient;
};

export const createPaints = (): Paints => {
  const gradient = gradientOf();
  return {
    gradient,
    toon: new MeshToonMaterial({ vertexColors: true, gradientMap: gradient }),
    glow: new MeshBasicMaterial({ vertexColors: true }),
    flame: new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }),
    window: new MeshBasicMaterial({ vertexColors: true }),
  };
};
