import { Option, String as Str, pipe } from "effect";

import { ZERO } from "#/consts.ts";

/** @hime5 utsushimi.keys.hash */
const HASH = { factor: 31, radix: 36, span: 4_294_967_296 };

const hashOf = (text: string): string => {
  let hash = ZERO;
  for (const char of text) {
    hash =
      (hash * HASH.factor +
        pipe(
          char,
          Str.codePointAt(ZERO),
          Option.getOrElse(() => ZERO),
        )) %
      HASH.span;
  }
  return hash.toString(HASH.radix);
};

/** @hime5 utsushimi.keys.model-keys */
export interface ModelKeys {
  readonly view: string;
  readonly tune: string;
  readonly user: string;
  readonly shapes: string;
  readonly eye: (defaults: string) => string;
  readonly phys: (defaults: string) => string;
}

const keysOf = (model: string): ModelKeys => ({
  view: `${model}.view.v1`,
  tune: `${model}.tune.v1`,
  user: `${model}.user.v1`,
  shapes: `${model}.keyMouthShapes.v1`,
  eye: (defaults) => `${model}.eye.v1.${hashOf(defaults)}`,
  phys: (defaults) => `${model}.phys.v1.${hashOf(defaults)}`,
});

/** @hime5 utsushimi.keys.shared-keys */
export const SHARED_KEYS = {
  sections: "keshin2d.ui.sections.v1",
  exprs: "keshin2d.ui.exprs.v1",
} as const;

/** @hime5 utsushimi.keys.keys */
export const Keys = { of: keysOf };
