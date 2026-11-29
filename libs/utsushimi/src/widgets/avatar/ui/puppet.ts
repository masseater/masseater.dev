import { Option, pipe } from "effect";

import { EYE_SIDES } from "#/entities/rig/index.ts";
import type {
  Avatar,
  EyeTune,
  Hair,
  Phys,
  ShapeMod,
  Tune,
  UserTaste,
} from "#/entities/rig/index.ts";
import type { Director } from "#/features/drive-avatar/index.ts";
import type { Renderer, View } from "#/shared/gl/index.ts";
import { Branch } from "#/shared/lib/branch.ts";
import type { Toggle } from "#/shared/lib/toggle.ts";
import { Assemblies } from "#/widgets/avatar/model/assembly.ts";
import type { Assembly } from "#/widgets/avatar/model/assembly.ts";

import { Canvas } from "./canvas.ts";
import { Painter } from "./painter.ts";

export interface PuppetSetup {
  readonly avatar: Avatar;
  readonly renderer: Readonly<Renderer>;
  readonly director: Director;
  readonly tune: Tune;
  readonly eyeTune: EyeTune;
  readonly user: UserTaste;
  readonly hair: Hair;
  readonly view: View;
  readonly showHair: Toggle;
  readonly mouthShapes: ReadonlyMap<string, ShapeMod>;
}

const MOUTH = { tiny: 1e-5, rate: 30, snap: 1e9 };

export class Puppet {
  readonly #setup: PuppetSetup;
  readonly #assembly: Assembly;
  readonly #canvas: Canvas;
  readonly #painter: Painter;

  private constructor(setup: PuppetSetup, assembly: Assembly) {
    this.#setup = setup;
    this.#assembly = assembly;
    this.#canvas = new Canvas(setup.renderer, setup.avatar.pictures);
    this.#canvas.prepare(assembly.layout.parts);
    this.#painter = new Painter(this.#canvas, {
      layout: assembly.layout,
      masks: assembly.masks,
      eyes: assembly.features.eyes,
      keyMouth: assembly.features.keyMouth,
      spec: setup.avatar.spec,
      tune: setup.tune,
    });
  }

  public static readonly make = (setup: PuppetSetup): Option.Option<Puppet> =>
    pipe(
      Assemblies.assemble({
        spec: setup.avatar.spec,
        tune: setup.tune,
        eyeTune: setup.eyeTune,
        user: setup.user,
        hair: setup.hair,
        current: setup.director.params.current,
        diffs: setup.director.expression.diffs,
        mouthShapes: setup.mouthShapes,
      }),
      Option.map((assembly) => new Puppet(setup, assembly)),
    );

  public get physics(): readonly Phys[] {
    return this.#assembly.physics.list;
  }

  public get diffKeys(): readonly string[] {
    return this.#assembly.layout.diffKeys;
  }

  public readonly step = (
    time: number,
    at: { readonly dt: number; readonly draw: boolean },
  ): void => {
    this.#setup.director.step(time, { dt: at.dt, diffs: this.#assembly.layout.diffKeys });
    this.render(time, at);
  };

  public readonly render = (
    time: number,
    at: { readonly dt: number; readonly draw: boolean },
  ): void => {
    this.#move(time, at.dt);
    if (!at.draw) {
      return;
    }
    this.#shape(at.dt);
    this.#painter.paint(this.#setup.view, this.#setup.showHair.on);
  };

  readonly #move = (time: number, dt: number): void => {
    const { director, tune, user } = this.#setup;
    const { built, face, stir } = this.#assembly;
    const { idle } = director;
    built.clock.tick(time, idle);
    face.compute(director.params.current, {
      ex: director.expression.values,
      tune,
      micOn: director.inputs.micOn,
      dt,
    });
    built.posture.place(built.head, {
      face: face.face,
      tune,
      user,
      idle,
      time,
      dt,
      act: director.inputs.bodyAct,
    });
    stir.step({
      dt,
      time,
      idle,
      tune,
      user,
      eyeRest: face.eyeRest,
      expression: director.expression.name,
    });
  };

  readonly #eyes = (): void => {
    const { features } = this.#assembly;
    const final = this.#assembly.face.face;
    for (const side of EYE_SIDES) {
      features.eyes[side].update({
        open: Branch.pick(side === "R", final.eyeR, final.eyeL),
        smile: final.eyeSmile,
        tilt: final.eyeTilt,
        jito: final.eyeJito,
        shut: final.eyeShut,
        gazeX: final.gazeX,
        gazeY: final.gazeY,
      });
    }
  };

  readonly #shape = (dt: number): void => {
    const { features, layout } = this.#assembly;
    this.#eyes();
    for (const side of EYE_SIDES) {
      features.brows[side].update();
    }
    features.nose.update();
    this.#canvas.deform(layout.parts);
    features.mouth.update();
    const { keyMouth } = features;
    keyMouth.step(this.#setup.director.mouthTargets(keyMouth, dt), {
      dt,
      rate: Branch.pick(dt > MOUTH.tiny, MOUTH.rate, MOUTH.snap),
    });
    keyMouth.update();
  };
}
