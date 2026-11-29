import { Option, Record as Rec } from "effect";

import { PARAM_TABLE } from "#/entities/rig/index.ts";
import type { ParamKey } from "#/entities/rig/index.ts";
import { PARAM_LABELS } from "#/widgets/control-panel/model/labels.ts";
import type { PanelParts } from "#/widgets/control-panel/model/parts.ts";

import { Dom } from "./dom.ts";
import { Sliders } from "./sliders.ts";
import type { Slider } from "./sliders.ts";

const OPEN = "open";

export class Manual {
  readonly #parts: PanelParts;
  readonly #handles = new Map<ParamKey, Slider>();
  readonly #section: HTMLElement;

  public constructor(parts: PanelParts, root: ParentNode) {
    this.#parts = parts;
    this.#section = Dom.find(root, '.sec[data-sec="manual"]', HTMLElement);
    const holder = Dom.find(root, "#sliders", HTMLElement);
    for (const key of Rec.keys(PARAM_TABLE)) {
      this.#add(holder, key);
    }
  }

  public readonly put = (key: ParamKey, value: number): void => {
    this.#parts.director.params.aim(key, value);
    for (const handle of Option.toArray(Option.fromNullishOr(this.#handles.get(key)))) {
      handle.put(value);
    }
  };

  public readonly sync = (): void => {
    if (this.#parts.director.mode === "manual" || !this.#section.classList.contains(OPEN)) {
      return;
    }
    const { current } = this.#parts.director.params;
    for (const [key, handle] of this.#handles) {
      handle.put(current[key]);
    }
  };

  readonly #add = (holder: HTMLElement, key: ParamKey): void => {
    const { director } = this.#parts;
    const { min, max } = PARAM_TABLE[key];
    const handle = Sliders.slider(
      holder,
      { label: PARAM_LABELS[key], min, max },
      {
        value: director.params.targetOf(key),
        change: (value) => {
          director.params.aim(key, value);
          if (director.mode !== "manual") {
            director.setMode("manual");
          }
        },
      },
    );
    this.#handles.set(key, handle);
  };
}
