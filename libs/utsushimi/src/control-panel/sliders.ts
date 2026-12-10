import { Option, pipe } from "effect";

import { Branch } from "#/branch.ts";

import { Dom } from "./dom.ts";

/** @hime5 utsushimi.sliders.steps */
const STEPS = 200;

/** @hime5 utsushimi.sliders.whole-from */
const WHOLE_FROM = 5;

/** @hime5 utsushimi.sliders.whole */
const WHOLE = 0;

/** @hime5 utsushimi.sliders.fine */
const FINE = 2;

/** @hime5 utsushimi.sliders.percent */
const PERCENT = 100;

/** @hime5 utsushimi.sliders.slider-spec */
export interface SliderSpec {
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly step?: number;
  readonly format?: (value: number) => string;
}

/** @hime5 utsushimi.sliders.slider */
export interface Slider {
  readonly input: HTMLInputElement;
  readonly show: () => void;
  readonly put: (value: number) => void;
}

/** @hime5 utsushimi.sliders.slider-bind */
export interface SliderBind {
  readonly value: number;
  readonly change: (value: number) => void;
}

const percent = (value: number): string => `${Math.round(value * PERCENT)}%`;

const formatOf =
  (spec: SliderSpec) =>
  (value: number): string =>
    pipe(
      Option.fromNullishOr(spec.format),
      Option.match({
        onNone: () => value.toFixed(Branch.pick(spec.max > WHOLE_FROM, WHOLE, FINE)),
        onSome: (format) => format(value),
      }),
    );

const rangeOf = (spec: SliderSpec, value: number): HTMLInputElement => {
  const input = Dom.el("input");
  input.type = "range";
  input.min = String(spec.min);
  input.max = String(spec.max);
  input.step = String(spec.step ?? (spec.max - spec.min) / STEPS);
  input.value = String(value);
  return input;
};

const slider = (root: HTMLElement, spec: SliderSpec, bind: SliderBind): Slider => {
  const input = rangeOf(spec, bind.value);
  const shown = Dom.el("span");
  const format = formatOf(spec);
  const show = (): void => {
    shown.textContent = format(Number(input.value));
  };
  input.addEventListener("input", () => {
    bind.change(Number(input.value));
    show();
  });
  show();
  root.append(
    Dom.el("label", { className: "sl" }, [Dom.el("span", { text: spec.label }), input, shown]),
  );
  return {
    input,
    show,
    put: (value): void => {
      input.value = String(value);
      show();
    },
  };
};

/** @hime5 utsushimi.sliders.sliders */
export const Sliders = { slider, percent };
