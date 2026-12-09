import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import { Branch } from "#/branch.ts";
import type { PanelParts } from "#/control-panel/parts.ts";
import { PHYS_NAMES, SHAPE_NAMES, Values } from "#/keep-settings/index.ts";
import type { Table } from "#/keep-settings/index.ts";
import type { Knobs } from "#/knobs.ts";
import { Num } from "#/num.ts";

import { Clipboard } from "./clipboard.ts";
import { Dom } from "./dom.ts";

/** @hime5 utsushimi.obs.same */
const SAME = 1e-6;

/** @hime5 utsushimi.obs.zoom-half */
const ZOOM_HALF = 1060;

/** @hime5 utsushimi.obs.tail */
const TAIL =
  "OBS の「ブラウザ」ソースの URL に貼ってください。調整を変えたら、もう一度コピーして貼り直します（マイクの声の覚えは、URL には入りません）。";

/** @hime5 utsushimi.obs.box-style */
const BOX_STYLE =
  "width:100%;box-sizing:border-box;margin-top:6px;font:11px/1.4 Consolas,monospace;background:#1b1c22;color:#e8e8ea;border:1px solid #474a58;border-radius:6px;padding:4px 6px";

/** @hime5 utsushimi.obs.numbers */
type Numbers = Readonly<Record<string, number>>;

const changed = <Key extends string, Named extends Key>(
  knobs: Knobs<Key>,
  names: Readonly<Record<Named, string>>,
): Numbers =>
  pipe(
    Rec.toEntries(names),
    Arr.filter(([key]) => Math.abs(knobs.read(key) - knobs.base(key)) > SAME),
    Arr.map(([key, name]) => [name, Num.round3(knobs.read(key))] as const),
    Rec.fromEntries,
  );

const selfNames = <Key extends string>(knobs: Knobs<Key>): Readonly<Record<Key, string>> =>
  pipe(
    knobs.values,
    Rec.map((_value, key) => key),
  );

const grouped = (entries: readonly (readonly [string, Numbers])[]): Table =>
  pipe(
    entries,
    Arr.filter(([, values]) => !Rec.isEmptyRecord(values)),
    Rec.fromEntries,
  );

const physSet = (parts: PanelParts): readonly (readonly [string, Table])[] => {
  const phys = grouped(
    pipe(
      parts.physics,
      Arr.map((each) => [each.spec.id, changed(each.tuning, PHYS_NAMES)] as const),
    ),
  );
  const uphys = pipe(
    parts.physics,
    Arr.filter((each) => Math.abs(each.tuning.values.taste - each.tuning.defaults.taste) > SAME),
    Arr.map((each) => [each.spec.id, Num.round3(each.tuning.values.taste)] as const),
    Rec.fromEntries,
  );
  return [
    ["phys", phys],
    ["uphys", uphys],
  ];
};

const setOf = (parts: PanelParts): Table => {
  const { tuning } = parts;
  const vowels = grouped(
    pipe(
      Rec.toEntries(tuning.shapes),
      Arr.map(([vowel, shape]) => [vowel, changed(shape, SHAPE_NAMES)] as const),
    ),
  );
  return pipe(
    [
      ["user", changed(tuning.user, selfNames(tuning.user))],
      ["tune", changed(tuning.tune, selfNames(tuning.tune))],
      ["eye", changed(tuning.eyeTune, selfNames(tuning.eyeTune))],
      ...physSet(parts),
      ["vowels", vowels],
    ] as const,
    Arr.filter(([, group]) => !Rec.isEmptyRecord(group)),
    Rec.fromEntries,
  );
};

const headOf = (parts: PanelParts): URLSearchParams => {
  const query = new URLSearchParams();
  query.set("model", parts.model);
  query.set("ui", "0");
  query.set("bg", "transparent");
  if (!parts.showHair.on) {
    query.set("hair", "0");
  }
  const { mode } = parts.director;
  if (mode === "camera" || mode === "demo") {
    query.set("mode", mode);
  }
  return query;
};

const urlOf = (parts: PanelParts): string => {
  const query = headOf(parts);
  const { view } = parts;
  query.set("cx", String(Math.round(view.values.cx)));
  query.set("cy", String(Math.round(view.values.cy)));
  query.set("zoom", String(Num.round3(ZOOM_HALF / view.values.half)));
  const set = setOf(parts);
  if (!Rec.isEmptyRecord(set)) {
    query.set("set", Values.jsonOf(set));
  }
  return `${location.origin}${location.pathname}?${query}`;
};

const boxOf = (message: HTMLElement): HTMLInputElement =>
  Option.getOrElse(Dom.maybe(document, "#obsbox", HTMLInputElement), () => {
    const box = Dom.el("input", { id: "obsbox", style: BOX_STYLE });
    box.type = "text";
    box.readOnly = true;
    box.spellcheck = false;
    message.before(box);
    return box;
  });

const wire =
  (parts: PanelParts) =>
  (root: ParentNode): void => {
    Dom.find(root, "#obsurl", HTMLElement).addEventListener("click", () => {
      const url = urlOf(parts);
      const message = Dom.find(root, "#obsmsg", HTMLElement);
      const box = boxOf(message);
      box.value = url;
      box.select();
      Clipboard.copy(url)((copied) => {
        message.textContent = `${Branch.pick(copied, "コピーしました。", "上の文字を選んでコピーしてください。")}${TAIL}`;
      });
    });
  };

/** @hime5 utsushimi.obs.obs */
export const Obs = { wire };
