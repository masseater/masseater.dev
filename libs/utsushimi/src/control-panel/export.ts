import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import { Branch } from "#/branch.ts";
import type { PanelParts } from "#/control-panel/parts.ts";
import { CAMERA_PARAM } from "#/drive-avatar/index.ts";
import { Tunings, Values } from "#/keep-settings/index.ts";
import type { Table } from "#/keep-settings/index.ts";
import { Num } from "#/num.ts";

import { Clipboard } from "./clipboard.ts";
import { Dom } from "./dom.ts";
import type { SectionState } from "./sections.ts";

const FACE_KEYS = [CAMERA_PARAM.mouthForm, CAMERA_PARAM.mouthWidth] as const;

/** @hime5 utsushimi.export.note */
const NOTE =
  "char.json の同じ名前の項目（tune・params・mouthVector・hat・physics_tune・mouthShapes・keyMouthShapes・eyeTune）と置き換えて、モデルを書き出し直すと初期値になります。口の形・口の幅は、「手で動かす」で動かしているときは、そのスライダーの今の値、それ以外のときは、今の初期値です。「動きの好み」の % は、使う人の好みなので、入りません。";

/** @hime5 utsushimi.export.area-style */
const AREA_STYLE =
  "width:100%;box-sizing:border-box;margin-top:6px;font:11px/1.4 Consolas,monospace;background:#1b1c22;color:#e8e8ea;border:1px solid #474a58;border-radius:6px";

/** @hime5 utsushimi.export.area-rows */
const AREA_ROWS = 9;

const faceOf = (parts: PanelParts): Table => {
  const { params, mode } = parts.director;
  return pipe(
    FACE_KEYS,
    Arr.map(
      (key) =>
        [
          key,
          Num.round2(Branch.pick(mode === "manual", params.targetOf(key), params.defaults[key])),
        ] as const,
    ),
    Rec.fromEntries,
  );
};

const optional = (key: string, value: Option.Option<unknown>): Table =>
  Option.match(value, { onNone: (): Table => ({}), onSome: (found): Table => ({ [key]: found }) });

const exportOf = (parts: PanelParts): Table => ({
  tune: pipe(parts.tuning.tune.values, Rec.map(Num.round2)),
  params: faceOf(parts),
  ...optional("mouthVector", Option.fromNullishOr(parts.spec.mouthVector)),
  ...optional(
    "physics_tune",
    Option.liftPredicate(Tunings.physOut(parts.physics), () =>
      Arr.isReadonlyArrayNonEmpty(parts.physics),
    ),
  ),
  keyMouthShapes: Tunings.shapesRounded(parts.tuning.shapes),
  eyeTune: pipe(parts.tuning.eyeTune.values, Rec.map(Num.round2)),
});

const areaOf = (): HTMLTextAreaElement => {
  const area = Dom.el("textarea", { style: AREA_STYLE });
  area.readOnly = true;
  area.rows = AREA_ROWS;
  area.spellcheck = false;
  return area;
};

const wire =
  (parts: PanelParts) =>
  (sections: SectionState): void => {
    const root = sections.add("export", "今の調整値を書き出す（初期値にする）");
    const button = Dom.el("button", { text: "今の調整値を書き出す" });
    const message = Dom.el("div", { style: "color:#9aa0b0;margin-top:4px" });
    let area = Option.none<HTMLTextAreaElement>();
    button.addEventListener("click", () => {
      const made = Option.getOrElse(area, () => {
        const fresh = areaOf();
        message.before(fresh);
        return fresh;
      });
      area = Option.some(made);
      made.value = Values.prettyOf(exportOf(parts));
      made.select();
      Clipboard.copy(made.value)((copied) => {
        message.textContent = `${Branch.pick(copied, "コピーしました。", "下の文字を選んでコピーしてください。")}${NOTE}`;
      });
    });
    root.append(button, message);
  };

/** @hime5 utsushimi.export.export */
export const Export = { wire };
