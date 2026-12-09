import { Option, Record as Rec, pipe } from "effect";

import { Branch } from "#/branch.ts";
import { DEGREE, ONE, TWO, ZERO } from "#/consts.ts";
import { Num } from "#/num.ts";
import { Values } from "#/vec.ts";

/** @hime5 utsushimi.camera.face-reading */
export interface FaceReading {
  readonly shapes: Readonly<Record<string, number>>;
  readonly matrix: readonly number[];
}

/** @hime5 utsushimi.camera.camera-targets */
export interface CameraTargets {
  readonly yaw: number;
  readonly pitch: number;
  readonly roll: number;
  readonly bodyX: number;
  readonly eyeR: number;
  readonly eyeL: number;
  readonly eyeSmile: number;
  readonly gazeX: number;
  readonly gazeY: number;
  readonly browY: number;
  readonly browAngle: number;
  readonly mouthOpen: Option.Option<number>;
  readonly mouthForm: number;
  readonly mouthWidth: number;
}

/** @hime5 utsushimi.drive-avatar.camera.camera */
const CAMERA = {
  yaw: 30,
  pitch: 25,
  roll: 25,
  bodyFromYaw: 60,
  eyeFrom: 0.12,
  eyeSpan: 0.45,
  smileFrom: 0.35,
  smileSpan: 0.4,
  gazeX: 0.8,
  gazeY: 0.7,
  browUp: 1.4,
  browDown: 0.8,
  angleDown: 0.9,
  angleUp: 0.8,
  jaw: 1.6,
  smileForm: 1.3,
  frown: 0.7,
  pucker: 0.6,
  smileWidth: 0.15,
  widthMin: 0.4,
  widthMax: 1.3,
};

/** @hime5 utsushimi.drive-avatar.camera.cell */
const CELL = { yawSin: 8, yawCos: 10, pitch: 9, rollSin: 1, rollCos: 5 };

const shapeOf =
  (shapes: Readonly<Record<string, number>>) =>
  (name: string): number =>
    pipe(
      Rec.get(shapes, name),
      Option.getOrElse(() => ZERO),
    );

const eyeOpen = (blink: number): number =>
  ONE - Num.clamp((blink - CAMERA.eyeFrom) / CAMERA.eyeSpan, ZERO, ONE);

const headOf = (
  matrix: readonly number[],
  sign: number,
): { readonly yaw: number; readonly pitch: number; readonly roll: number } => {
  const cell = (index: number): number => Values.at(matrix, index);
  const yaw = Num.clamp(
    (Math.atan2(cell(CELL.yawSin), cell(CELL.yawCos)) / DEGREE) * -sign,
    -CAMERA.yaw,
    CAMERA.yaw,
  );
  const tip = Num.clamp(-cell(CELL.pitch), -ONE, ONE);
  const pitch = Num.clamp((Math.asin(tip) / DEGREE) * -ONE, -CAMERA.pitch, CAMERA.pitch);
  const roll = Num.clamp(
    (Math.atan2(cell(CELL.rollSin), cell(CELL.rollCos)) / DEGREE) * -sign,
    -CAMERA.roll,
    CAMERA.roll,
  );
  return { yaw, pitch, roll };
};

const eyesOf = (
  shape: (name: string) => number,
  mirror: boolean,
): {
  readonly eyeR: number;
  readonly eyeL: number;
  readonly gazeX: number;
  readonly gazeY: number;
} => {
  const near = Branch.pick(mirror, "Left", "Right");
  const far = Branch.pick(mirror, "Right", "Left");
  const sign = Branch.pick(mirror, ONE, -ONE);
  return {
    eyeR: eyeOpen(shape(`eyeBlink${near}`)),
    eyeL: eyeOpen(shape(`eyeBlink${far}`)),
    gazeX: Num.clamp(
      (shape("eyeLookInLeft") -
        shape("eyeLookOutLeft") +
        (shape("eyeLookOutRight") - shape("eyeLookInRight"))) *
        CAMERA.gazeX *
        sign,
      -ONE,
      ONE,
    ),
    gazeY: Num.clamp(
      (shape("eyeLookDownLeft") +
        shape("eyeLookDownRight") -
        (shape("eyeLookUpLeft") + shape("eyeLookUpRight"))) *
        CAMERA.gazeY,
      -ONE,
      ONE,
    ),
  };
};

const browsOf = (
  shape: (name: string) => number,
): { readonly browY: number; readonly browAngle: number } => {
  const down = shape("browDownLeft") + shape("browDownRight");
  return {
    browY: Num.clamp(shape("browInnerUp") * CAMERA.browUp - down * CAMERA.browDown, -ONE, ONE),
    browAngle: Num.clamp(
      down * CAMERA.angleDown - shape("browInnerUp") * CAMERA.angleUp,
      -ONE,
      ONE,
    ),
  };
};

const mouthOf = (
  shape: (name: string) => number,
  micOn: boolean,
): Pick<CameraTargets, "eyeSmile" | "mouthOpen" | "mouthForm" | "mouthWidth"> => {
  const smile = (shape("mouthSmileLeft") + shape("mouthSmileRight")) / TWO;
  return {
    eyeSmile: Num.clamp((smile - CAMERA.smileFrom) / CAMERA.smileSpan, ZERO, ONE),
    mouthOpen: Option.liftPredicate(
      Num.clamp(shape("jawOpen") * CAMERA.jaw, ZERO, ONE),
      () => !micOn,
    ),
    mouthForm: Num.clamp(
      smile * CAMERA.smileForm -
        (shape("mouthFrownLeft") + shape("mouthFrownRight")) * CAMERA.frown,
      -ONE,
      ONE,
    ),
    mouthWidth: Num.clamp(
      ONE - shape("mouthPucker") * CAMERA.pucker + smile * CAMERA.smileWidth,
      CAMERA.widthMin,
      CAMERA.widthMax,
    ),
  };
};

const targetsOf = (
  reading: FaceReading,
  at: { readonly mirror: boolean; readonly micOn: boolean },
): CameraTargets => {
  const shape = shapeOf(reading.shapes);
  const head = headOf(reading.matrix, Branch.pick(at.mirror, ONE, -ONE));
  return {
    ...head,
    bodyX: Num.clamp(head.yaw / CAMERA.bodyFromYaw, -ONE, ONE),
    ...eyesOf(shape, at.mirror),
    ...browsOf(shape),
    ...mouthOf(shape, at.micOn),
  };
};

/** @hime5 utsushimi.drive-avatar.camera.camera-functions */
export const Camera = { targetsOf };
