import { Array as Arr, pipe } from "effect";
import {
  Box3,
  BoxGeometry,
  Color,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Mesh,
  Object3D,
  Quaternion,
  Shape,
  Vector2,
  Vector3,
} from "three";
import type { BufferGeometry, Material } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

/** @hime5 tactics-base.mesh.triple */
export type Triple = readonly number[];

/** @hime5 tactics-base.mesh.mesh-data */
export type MeshData = Readonly<{
  boxes: readonly Readonly<{ min: Triple; max: Triple; color: string }>[];
  beams: readonly Readonly<{ from: Triple; to: Triple; width: number; color: string }>[];
  cylinders: readonly Readonly<{
    top: number;
    bottom: number;
    height: number;
    sides: number;
    turn: Triple;
    at: Triple;
    color: string;
  }>[];
  slabs: readonly Readonly<{
    size: Triple;
    shift: Triple;
    turn: Triple;
    at: Triple;
    color: string;
  }>[];
  prisms: readonly Readonly<{
    outline: readonly Triple[];
    depth: number;
    at: Triple;
    color: string;
  }>[];
}>;

/** @hime5 tactics-base.mesh.color-size */
const COLOR_SIZE = 3;

/** @hime5 tactics-base.mesh.midway */
const MIDWAY = 0.5;

const vector = (triple: Triple): Vector3 => new Vector3().fromArray(triple);

const turned = (geometry: BufferGeometry, turn: Triple): BufferGeometry => {
  const euler = new Euler().setFromVector3(vector(turn));
  return geometry.applyQuaternion(new Quaternion().setFromEuler(euler));
};

const moved = (geometry: BufferGeometry, by: Vector3): BufferGeometry =>
  geometry.translate(by.x, by.y, by.z);

const flatOf = (geometry: BufferGeometry): BufferGeometry => {
  if (geometry.index === null) {
    return geometry;
  }
  return geometry.toNonIndexed();
};

const tinted = (geometry: BufferGeometry, color: string): BufferGeometry => {
  const flat = flatOf(geometry);
  flat.computeVertexNormals();
  const tint = new Color(color).toArray();
  const colors = Arr.flatten(Arr.makeBy(flat.getAttribute("position").count, () => tint));
  return flat.setAttribute("color", new Float32BufferAttribute(colors, COLOR_SIZE));
};

const boxed = (size: Vector3): BufferGeometry => new BoxGeometry(size.x, size.y, size.z);

type Item<Key extends keyof MeshData> = MeshData[Key][number];

const boxOf = ({ min, max, color }: Item<"boxes">): BufferGeometry => {
  const bounds = new Box3(vector(min), vector(max));
  const box = boxed(bounds.getSize(new Vector3()));
  const center = bounds.getCenter(new Vector3());
  return tinted(moved(box, center), color);
};

const beamOf = ({ from, to, width, color }: Item<"beams">): BufferGeometry => {
  const span = vector(to).sub(vector(from));
  const beam = new BoxGeometry(width, span.length(), width);
  const lean = new Quaternion().setFromUnitVectors(Object3D.DEFAULT_UP, span.normalize());
  beam.applyQuaternion(lean);
  const middle = vector(from).lerp(vector(to), MIDWAY);
  return tinted(moved(beam, middle), color);
};

const cylinderOf = (item: Item<"cylinders">): BufferGeometry => {
  const cylinder = new CylinderGeometry(item.top, item.bottom, item.height, item.sides);
  return tinted(moved(turned(cylinder, item.turn), vector(item.at)), item.color);
};

const slabOf = ({ size, shift, turn, at, color }: Item<"slabs">): BufferGeometry => {
  const shifted = moved(boxed(vector(size)), vector(shift));
  const slab = turned(shifted, turn);
  return tinted(moved(slab, vector(at)), color);
};

const cornerOf = (point: Triple): Vector2 => new Vector2().fromArray(point);

const prismOf = ({ outline, depth, at, color }: Item<"prisms">): BufferGeometry => {
  const shape = new Shape(pipe(outline, Arr.map(cornerOf)));
  const prism = new ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  return tinted(moved(prism, vector(at)), color);
};

export const isEmpty = (data: MeshData): boolean =>
  Arr.isReadonlyArrayEmpty([
    ...data.boxes,
    ...data.beams,
    ...data.cylinders,
    ...data.slabs,
    ...data.prisms,
  ]);

export const geometryOf = (data: MeshData): BufferGeometry =>
  mergeGeometries([
    ...pipe(data.boxes, Arr.map(boxOf)),
    ...pipe(data.beams, Arr.map(beamOf)),
    ...pipe(data.cylinders, Arr.map(cylinderOf)),
    ...pipe(data.slabs, Arr.map(slabOf)),
    ...pipe(data.prisms, Arr.map(prismOf)),
  ]);

export const solidOf = (data: MeshData, material: Material): Mesh => {
  const solid = new Mesh(geometryOf(data), material);
  solid.castShadow = true;
  solid.receiveShadow = true;
  return solid;
};

export const partOf = (data: MeshData, material: Material): Object3D => {
  if (isEmpty(data)) {
    return new Object3D();
  }
  return solidOf(data, material);
};

export const boxesOf = (boxes: MeshData["boxes"]): MeshData => ({
  boxes,
  beams: [],
  cylinders: [],
  slabs: [],
  prisms: [],
});
