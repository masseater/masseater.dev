import { aimSun } from "#/entities/daylight/index.ts";
import type { Screen } from "#/entities/screen/index.ts";
import { aim } from "#/entities/view/index.ts";
import type { Framing } from "#/entities/view/index.ts";

import type { Cue, Director } from "./direct.ts";
import { fitTo } from "./fit.ts";
import type { Fit } from "./fit.ts";
import { lookOf } from "./look.ts";
import type { Set } from "./set.ts";

export type Crew = Readonly<{ screen: Screen; set: Set; direct: Director }>;

type Frame = Readonly<{ fit: Fit; framing: Framing; cue: Cue }>;

const expose = ({ screen, set }: Crew, { fit, framing, cue }: Frame): void => {
  screen.renderer.shadowMap.needsUpdate = true;
  const exposure = screen.shoot({
    scene: set.world.scene,
    camera: set.camera,
    ...fit,
    tag: "main",
  });
  screen.develop(exposure, lookOf(framing, set.mood, cue.glow));
  if (cue.overlaid) {
    screen.stamp(exposure);
  }
  screen.show(exposure, fit.zoom);
};

export const painter =
  (crew: Crew) =>
  (time: number): void => {
    const { screen, set, direct } = crew;
    const fit = fitTo(set.host, screen.renderer.domElement);
    const framing = set.lookout.frame(fit.aspect);
    aim(set.camera, framing, fit.aspect);
    aimSun(set.world.lights, set.mood, framing);
    screen.post.time.value = time;
    expose(crew, { fit, framing, cue: direct({ fit, framing, time }) });
    set.host.dataset["scene"] = "drawn";
  };
