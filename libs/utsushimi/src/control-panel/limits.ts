import { Array as Arr, Option, pipe } from "effect";

import { ZERO } from "#/consts.ts";
import { LIMIT_KEYS, LIMIT_STEP } from "#/control-panel/labels.ts";
import type { PanelParts } from "#/control-panel/parts.ts";
import { MODE } from "#/drive-avatar/index.ts";

import type { PanelTools } from "./block-setup.ts";
import { Dom } from "./dom.ts";
import type { Manual } from "./manual.ts";
import { TuneSpecs } from "./tune-specs.ts";

/** @hime5 utsushimi.limits.aim */
const AIM = { yaw: 30, pitch: 25 };

/** @hime5 utsushimi.limits.directions */
const DIRECTIONS = [
  { label: "左上", across: -1, up: 1 },
  { label: "上", across: 0, up: 1 },
  { label: "右上", across: 1, up: 1 },
  { label: "左", across: -1, up: 0 },
  { label: "正面", across: 0, up: 0 },
  { label: "右", across: 1, up: 0 },
  { label: "左下", across: -1, up: -1 },
  { label: "下", across: 0, up: -1 },
  { label: "右下", across: 1, up: -1 },
] as const;

const sideOf = (value: number, names: { readonly less: string; readonly more: string }): string => {
  if (value > ZERO) {
    return names.more;
  }
  if (value < ZERO) {
    return names.less;
  }
  return "";
};

const titleOf = (across: number, up: number): string =>
  `${sideOf(up, { less: "下", more: "上" })}${sideOf(across, { less: "左", more: "右" })}` ||
  "正面";

const grid = (parts: PanelParts, manual: Manual): HTMLElement => {
  const holder = Dom.el("div", {
    id: "dirs",
    style: "display:grid;grid-template-columns:repeat(3,52px);gap:4px;margin-bottom:8px",
  });
  for (const { label, across, up } of DIRECTIONS) {
    const button = Dom.el("button", {
      text: label,
      title: titleOf(across, up),
      style: "padding:6px 0;text-align:center",
    });
    button.addEventListener("click", () => {
      parts.director.setMode(MODE.manual);
      manual.put("yaw", across * AIM.yaw);
      manual.put("pitch", up * AIM.pitch);
      manual.put("roll", ZERO);
      manual.put("bodyX", ZERO);
      for (const other of Dom.all(holder, "button", HTMLElement)) {
        other.classList.toggle("on", other === button);
      }
    });
    holder.append(button);
  }
  return holder;
};

const backButton = (parts: PanelParts): HTMLElement => {
  const back = Dom.el("button", {
    id: "dirback",
    text: "止めるのをやめる",
    title: "向きを止める前の動かし方（マウスなど）へ戻します",
    style: "margin-top:6px",
  });
  back.addEventListener("click", () => {
    parts.director.setMode(parts.director.lastLive);
  });
  return back;
};

const wire =
  (parts: PanelParts) =>
  (at: { readonly root: ParentNode; readonly tools: PanelTools }): void => {
    const holder = Dom.find(at.root, "#p_limits", HTMLElement);
    holder.append(
      Dom.el("h3", { text: "向きの上限" }),
      Dom.el("div", {
        className: "hint",
        style: "margin:0 0 6px",
        text: "向きのボタンを押すと、その向きの上限いっぱいで顔が止まります。止めたまま、下の上限を動かして、崩れない所・好みの所に決めてください。",
      }),
      grid(parts, at.tools.manual),
    );
    at.tools.board.build(holder, TuneSpecs.specs(LIMIT_KEYS, Option.some(LIMIT_STEP)));
    holder.append(backButton(parts));
    at.tools.resets.add(() => {
      at.tools.board.reset(LIMIT_KEYS);
    });
  };

const press = (root: ParentNode, direction: number): void => {
  const found = pipe(Dom.all(root, "#dirs button", HTMLElement), Arr.get(direction));
  for (const button of Option.toArray(found)) {
    button.click();
  }
};

/** @hime5 utsushimi.limits.limits */
export const Limits = { wire, press };
