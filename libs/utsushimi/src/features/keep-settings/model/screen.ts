import { Option, Schema } from "effect";

import type { Knobs } from "#/shared/lib/knobs.ts";
import { Num } from "#/shared/lib/num.ts";
import { Storage } from "#/shared/lib/storage.ts";

import type { ModelKeys } from "./keys.ts";
import { SHARED_KEYS } from "./keys.ts";

export type ViewKnob = "cx" | "cy" | "half";

const SavedView = Schema.Struct({ cx: Schema.Finite, cy: Schema.Finite, half: Schema.Finite });

const SectionsSchema = Schema.Record(Schema.String, Schema.Boolean);

export type Sections = typeof SectionsSchema.Type;

const HALF = { min: 60, max: 6000 };
const OPEN = "1";
const CLOSED = "0";

const loadView = (keys: ModelKeys, view: Knobs<ViewKnob>): void => {
  const saved = Storage.read(keys.view, SavedView);
  if (Option.isSome(saved)) {
    view.set("cx", saved.value.cx);
    view.set("cy", saved.value.cy);
    view.set("half", Num.clamp(saved.value.half, HALF.min, HALF.max));
  }
};

const saveView = (keys: ModelKeys, view: Knobs<ViewKnob>): Option.Option<string> =>
  Storage.write(keys.view, SavedView, view.values);

const loadSections = (): Sections =>
  Option.getOrElse(Storage.read(SHARED_KEYS.sections, SectionsSchema), (): Sections => ({}));

const saveSections = (sections: Sections): Option.Option<string> =>
  Storage.write(SHARED_KEYS.sections, SectionsSchema, sections);

const loadExprsOpen = (): boolean =>
  Option.exists(Storage.readText(SHARED_KEYS.exprs), (text) => text === OPEN);

const saveExprsOpen = (open: boolean): Option.Option<string> => {
  if (open) {
    return Storage.writeText(SHARED_KEYS.exprs, OPEN);
  }
  return Storage.writeText(SHARED_KEYS.exprs, CLOSED);
};

export const Screen = {
  loadView,
  saveView,
  loadSections,
  saveSections,
  loadExprsOpen,
  saveExprsOpen,
  HALF,
};
