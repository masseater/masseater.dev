import { Option, Predicate, String as Str, pipe } from "effect";

import { HARNESS_SEED, seededDraw } from "#/seeded.test.support.ts";

/** @hime5 utsushimi.harness-init.test.support.name */
const NAME = "getContext";
Math.random = seededDraw(HARNESS_SEED);

const options = (given: unknown): object => {
  if (Predicate.isObject(given)) {
    return { ...given, preserveDrawingBuffer: true };
  }
  return { preserveDrawingBuffer: true };
};

const keepBuffer = (kind: string, given: unknown): unknown => {
  if (Str.startsWith("webgl")(kind)) {
    return options(given);
  }
  return given;
};

const patch = (descriptor: PropertyDescriptor): void => {
  const original: unknown = descriptor.value;
  if (Predicate.isFunction(original)) {
    Object.defineProperty(HTMLCanvasElement.prototype, NAME, {
      ...descriptor,
      value(this: HTMLCanvasElement, kind: string, given?: unknown): unknown {
        const context: unknown = original.call(this, kind, keepBuffer(kind, given));
        return context;
      },
    });
  }
};

pipe(
  Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, NAME),
  Option.fromNullishOr,
  Option.map(patch),
);
