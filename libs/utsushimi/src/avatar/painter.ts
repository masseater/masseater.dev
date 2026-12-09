import { Option } from "effect";

import type { EyePaint, Layout, Masks, PartPaint } from "#/avatar/layout.ts";
import { Branch } from "#/branch.ts";
import { ONE, ZERO } from "#/consts.ts";
import { EYE_L, EYE_R, FACE, NONE } from "#/gl/index.ts";
import type { Selector, View } from "#/gl/index.ts";
import { EYE_SIDE } from "#/rig/index.ts";
import type { AvatarSpec, Eye, EyeSide, KeyMouth, Tune } from "#/rig/index.ts";

import type { Canvas } from "./canvas.ts";

/** @hime5 utsushimi.painter.hair */
const HAIR = /^(?:結び髪|後ろ髪|頭\/前髪|頭\/帽子|頭\/ピン留め|頭\/顔\/輪郭\/前髪影)/u;

/** @hime5 utsushimi.painter.invisible */
const INVISIBLE = 0.003;

/** @hime5 utsushimi.painter.multiply */
const MULTIPLY = "multiply";

/** @hime5 utsushimi.painter.flat */
const FLAT = 0;

/** @hime5 utsushimi.painter.paint-scene */
export interface PaintScene {
  readonly layout: Layout;
  readonly masks: Masks;
  readonly eyes: Readonly<Record<EyeSide, Eye>>;
  readonly keyMouth: KeyMouth;
  readonly spec: AvatarSpec;
  readonly tune: Tune;
}

const eyeSelector = (side: EyeSide): Selector => {
  if (side === EYE_SIDE.right) {
    return EYE_R;
  }
  return EYE_L;
};

const freeOf = (tune: Tune): Selector => {
  if (tune.lash > ZERO) {
    return NONE;
  }
  return FACE;
};

const hairHidden = (paint: PartPaint, showHair: boolean): boolean =>
  !showHair && HAIR.test(paint.placed.layer.path);

const layerHidden = (paint: PartPaint): boolean =>
  Option.isNone(paint.alpha) &&
  paint.placed.layer.hidden === true &&
  Option.isNone(paint.placed.part.diff);

const alphaOf = (paint: PartPaint, showHair: boolean): Option.Option<number> => {
  const { layer, part } = paint.placed;
  if (hairHidden(paint, showHair) || layerHidden(paint)) {
    return Option.none();
  }
  const alpha = Option.getOrElse(paint.alpha, () => part.alpha)() * layer.opacity;
  return Option.liftPredicate(alpha, (value) => value > INVISIBLE);
};

export class Painter {
  readonly #canvas: Canvas;
  readonly #scene: PaintScene;

  public constructor(canvas: Canvas, scene: PaintScene) {
    this.#canvas = canvas;
    this.#scene = scene;
  }

  public readonly paint = (view: View, showHair: boolean): void => {
    this.#mask(view);
    for (const paint of this.#scene.layout.paints) {
      if (paint.kind === "mouth") {
        this.#mouth();
      } else if (paint.kind === "eye") {
        this.#eye(paint, showHair);
      } else {
        this.#part(paint, showHair);
      }
    }
  };

  readonly #mask = (view: View): void => {
    const { renderer } = this.#canvas;
    const { face, right, left } = this.#scene.masks;
    renderer.resize();
    renderer.beginMask(view);
    renderer.maskChannel(FACE, () => {
      this.#canvas.drawPart(face, ONE);
    });
    renderer.maskChannel(EYE_R, () => {
      this.#canvas.drawPart(right, right.part.alpha());
    });
    renderer.maskChannel(EYE_L, () => {
      this.#canvas.drawPart(left, left.part.alpha());
    });
    renderer.endMask();
  };

  readonly #mouth = (): void => {
    const { renderer } = this.#canvas;
    renderer.blend(false);
    renderer.layer(
      () => {
        this.#canvas.drawStrips(this.#scene.keyMouth.draw());
      },
      { first: FACE, second: NONE, alpha: ONE },
    );
  };

  readonly #eye = (paint: EyePaint, showHair: boolean): void => {
    const eye = this.#scene.eyes[paint.side];
    const free = freeOf(this.#scene.tune);
    Option.match(paint.over, {
      onNone: () => {
        this.#eyeBase(eye, free);
      },
      onSome: (over) => {
        if (showHair) {
          this.#canvas.renderer.layer(this.#lash(eye, FLAT), {
            first: free,
            second: NONE,
            alpha: over,
          });
        }
      },
    });
  };

  readonly #eyeBase = (eye: Eye, free: Selector): void => {
    const { renderer } = this.#canvas;
    const { spec } = this.#scene;
    renderer.blend(false);
    renderer.select(Branch.pick(spec.eyeLineClip === true, FACE, free), NONE);
    this.#canvas.drawStrips(eye.keyEye.under(eye.map));
    Option.map(Option.fromNullishOr(spec.lidShadow), ([dy, alpha]) => {
      renderer.layer(this.#lash(eye, dy), { first: eyeSelector(eye.side), second: FACE, alpha });
      return alpha;
    });
    renderer.layer(this.#lash(eye, FLAT), { first: free, second: NONE, alpha: ONE });
  };

  readonly #lash = (eye: Eye, dy: number) => (): void => {
    this.#canvas.drawStrips(eye.keyEye.lash(dy, eye.map));
  };

  readonly #part = (paint: PartPaint, showHair: boolean): void => {
    Option.map(alphaOf(paint, showHair), (alpha) => {
      const { part } = paint.placed;
      const { renderer } = this.#canvas;
      renderer.blend(paint.placed.layer.blend === MULTIPLY);
      const lashFree = part.lashFree && this.#scene.tune.lash > ZERO;
      renderer.select(Branch.pick(lashFree, NONE, part.first), part.second);
      Option.match(paint.tint, {
        onNone: () => {
          this.#canvas.drawPart(paint.placed, alpha);
        },
        onSome: (tint) => {
          renderer.tint(tint);
          this.#canvas.drawPart(paint.placed, alpha);
          renderer.untint();
        },
      });
      return alpha;
    });
  };
}
