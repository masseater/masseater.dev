import { MathUtils, Vector3 } from "three";

/** @hime5 tactics-base.sight.bearing */
export type Bearing = Readonly<{ yaw: number; pitch: number }>;

export const sightOf = ({ yaw, pitch }: Bearing): Vector3 => {
  const turn = MathUtils.degToRad(yaw);
  const tilt = MathUtils.degToRad(pitch);
  return new Vector3(
    Math.cos(tilt) * Math.sin(turn),
    Math.sin(tilt),
    Math.cos(tilt) * Math.cos(turn),
  );
};
