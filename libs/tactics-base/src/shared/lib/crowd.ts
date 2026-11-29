import { InstancedMesh } from "three";
import type { BufferGeometry, Color, Material, Matrix4 } from "three";

export type Member = Readonly<{ matrix: Matrix4; tint: Color }>;

export type Crowd = Readonly<{
  geometry: BufferGeometry;
  material: Material;
  members: readonly Member[];
}>;

export const crowdOf = ({ geometry, material, members }: Crowd): InstancedMesh => {
  const crowd = new InstancedMesh(geometry, material, members.length);
  for (const [index, member] of members.entries()) {
    crowd.setMatrixAt(index, member.matrix);
    crowd.setColorAt(index, member.tint);
  }
  crowd.instanceMatrix.needsUpdate = true;
  crowd.frustumCulled = false;
  return crowd;
};
