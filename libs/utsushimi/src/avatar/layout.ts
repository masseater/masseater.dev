import { Array as Arr, Option, Record as Rec, String as Str, pipe } from "effect";

import { EYE_L, EYE_R, NONE } from "#/gl/index.ts";
import type { Selector, Tint } from "#/gl/index.ts";
import { Classify, DiffParts, EYE_SIDES, sideOfName } from "#/rig/index.ts";
import type { Builder, EyeSide, Layer, Part } from "#/rig/index.ts";

/** @hime5 utsushimi.layout.placed */
export interface Placed {
  readonly layer: Layer;
  readonly part: Part;
}

/** @hime5 utsushimi.layout.part-paint */
export interface PartPaint {
  readonly kind: "part";
  readonly placed: Placed;
  readonly alpha: Option.Option<() => number>;
  readonly tint: Option.Option<Tint>;
}

/** @hime5 utsushimi.layout.mouth-paint */
export interface MouthPaint {
  readonly kind: "mouth";
}

/** @hime5 utsushimi.layout.eye-paint */
export interface EyePaint {
  readonly kind: "eye";
  readonly side: EyeSide;
  readonly over: Option.Option<number>;
}

/** @hime5 utsushimi.layout.paint */
export type Paint = PartPaint | MouthPaint | EyePaint;

/** @hime5 utsushimi.layout.masks */
export interface Masks {
  readonly face: Placed;
  readonly right: Placed;
  readonly left: Placed;
}

/** @hime5 utsushimi.avatar.layout.layout */
export interface Layout {
  readonly parts: readonly Placed[];
  readonly paints: readonly Paint[];
  readonly diffKeys: readonly string[];
}

/** @hime5 utsushimi.layout.layout */
const LAYOUT = {
  diff: "表情差分",
  eyeKey: "目キー_",
  mouth: "頭/顔/口",
  bangs: "頭/前髪",
  brow: "頭/顔/眉毛",
  browShow: 0.92,
  noLash: 0,
};

/** @hime5 utsushimi.layout.iris-after */
const IRIS_AFTER: Readonly<Record<string, Selector>> = {
  ハイライト1R: EYE_R,
  ハイライト1L: EYE_L,
};

const plain = (placed: Placed): PartPaint => ({
  kind: "part",
  placed,
  alpha: Option.none(),
  tint: Option.none(),
});

class Composer {
  public readonly parts: Placed[] = [];
  public readonly paints: Paint[] = [];
  readonly #builder: Builder;
  readonly #diffs: readonly Placed[];
  readonly #brows: Placed[] = [];
  readonly #eyesDone = new Set<EyeSide>();
  #mouthDone = false;
  #diffDone = false;

  public constructor(builder: Builder) {
    this.#builder = builder;
    this.#diffs = pipe(
      builder.scene.spec.layers,
      Arr.filter((layer) => Str.startsWith(LAYOUT.diff)(layer.path)),
      Arr.map((layer) => ({ layer, part: DiffParts.diffPart(builder.scene, layer) })),
    );
    this.parts.push(...this.#diffs);
  }

  public readonly place = (layer: Layer): void => {
    if (Str.startsWith(LAYOUT.diff)(layer.path) || this.#keyed(layer)) {
      return;
    }
    if (layer.path === LAYOUT.bangs) {
      this.#faceDiffs();
    }
    Option.map(Classify.classify(this.#builder, layer), (part) => this.#add({ layer, part }));
  };

  public readonly finish = (): Layout => {
    this.#lashOver();
    this.#browsOver();
    return { parts: this.parts, paints: this.paints, diffKeys: this.#diffKeys() };
  };

  readonly #lashOver = (): void => {
    const lashOver = this.#builder.scene.spec.lashOver ?? LAYOUT.noLash;
    if (lashOver > LAYOUT.noLash) {
      for (const side of EYE_SIDES) {
        this.paints.push({ kind: "eye", side, over: Option.some(lashOver) });
      }
    }
  };

  readonly #browsOver = (): void => {
    const { spec, face } = this.#builder.scene;
    for (const placed of this.#brows) {
      this.paints.push({
        kind: "part",
        placed,
        alpha: Option.some(() => face.browShow * LAYOUT.browShow),
        tint: Option.fromNullishOr(spec.browTint),
      });
    }
  };

  readonly #add = (placed: Placed): Placed => {
    this.parts.push(placed);
    this.paints.push(plain(placed));
    pipe(
      IRIS_AFTER,
      Rec.get(placed.layer.name),
      Option.map((selector) => {
        this.#pushDiffs((diff) => diff.part.second !== NONE && diff.part.second === selector);
        return selector;
      }),
    );
    if (placed.layer.path === LAYOUT.brow) {
      this.#brows.push(placed);
    }
    return placed;
  };

  readonly #keyed = (layer: Layer): boolean => {
    if (Str.startsWith(LAYOUT.eyeKey)(layer.name)) {
      this.#eye(sideOfName(layer.name));
      return true;
    }
    if (Str.startsWith(LAYOUT.mouth)(layer.path)) {
      this.#mouth();
      return true;
    }
    return false;
  };

  readonly #eye = (side: EyeSide): void => {
    if (this.#eyesDone.has(side)) {
      return;
    }
    this.#eyesDone.add(side);
    this.paints.push({ kind: "eye", side, over: Option.none() });
  };

  readonly #mouth = (): void => {
    if (this.#mouthDone) {
      return;
    }
    this.#mouthDone = true;
    this.paints.push({ kind: "mouth" });
  };

  readonly #faceDiffs = (): void => {
    if (this.#diffDone) {
      return;
    }
    this.#diffDone = true;
    this.#pushDiffs((diff) => diff.part.second === NONE);
  };

  readonly #pushDiffs = (test: (diff: Placed) => boolean): void => {
    for (const diff of this.#diffs) {
      if (test(diff)) {
        this.paints.push(plain(diff));
      }
    }
  };

  readonly #diffKeys = (): readonly string[] =>
    pipe(
      this.parts,
      Arr.map((placed) => placed.part.diff),
      Arr.getSomes,
    );
}

const placedNamed = (layout: Layout, name: string): Option.Option<Placed> =>
  pipe(
    layout.parts,
    Arr.findFirst((placed) => placed.layer.name === name),
  );

const masksOf = (layout: Layout): Option.Option<Masks> =>
  Option.all({
    face: placedNamed(layout, "輪郭ベース"),
    right: placedNamed(layout, "白目R"),
    left: placedNamed(layout, "白目L"),
  });

const compose = (builder: Builder): Layout => {
  const composer = new Composer(builder);
  for (const layer of builder.scene.spec.layers) {
    composer.place(layer);
  }
  return composer.finish();
};

/** @hime5 utsushimi.layout.layouts */
export const Layouts = { compose, masksOf };
