import { Array as Arr, pipe } from "effect";

import { Dom } from "./dom.ts";

const { el } = Dom;

/** @hime5 utsushimi.markup.backgrounds */
const BACKGROUNDS = [
  ["room", "明るい色"],
  ["dark", "暗い色"],
  ["white", "白"],
  ["green", "緑（クロマキー）"],
  ["transparent", "透過（OBS のブラウザソース用）"],
] as const;

/** @hime5 utsushimi.markup.modes */
const MODES = [
  ["mouse", "カーソルの方を向きます", "マウス"],
  ["camera", "Web カメラで、顔の動きに合わせます", "カメラ"],
  ["demo", "ひとり芝居を、くり返し再生します", "おまかせ"],
] as const;

/** @hime5 utsushimi.markup.pref-blocks */
const PREF_BLOCKS = ["p_feel", "p_limits", "p_lip", "vowels", "p_reset"] as const;

const checkbox = (id: string, checked: boolean): HTMLInputElement => {
  const input = el("input", { id });
  input.type = "checkbox";
  input.checked = checked;
  return input;
};

const head = (): HTMLElement => {
  const select = el("select", { id: "modelsel", title: "モデルを切り替えます" });
  select.hidden = true;
  return el("div", { className: "uihead" }, [
    el("span", { className: "brand" }, ["Keshin2D", el("small", { id: "modelname" })]),
    select,
    el("button", {
      id: "hide",
      className: "ghost",
      title: "パネルを隠す（H キーでも切り替え）",
      text: "隠す ✕",
    }),
  ]);
};

const moving = (): readonly HTMLElement[] => [
  el("h2", { text: "動かし方" }),
  el(
    "div",
    { className: "seg", id: "modes" },
    pipe(
      MODES,
      Arr.map(([mode, title, text]) => el("button", { data: { mode }, title, text })),
    ),
  ),
  el("div", { className: "row", id: "camopts" }, [
    el("label", { className: "chk" }, [
      checkbox("mirror", true),
      " 鏡写し（自分が右を向くと、画面でも右へ）",
    ]),
  ]),
  el("div", { id: "status" }),
];

const voice = (): readonly HTMLElement[] => [
  el("h2", { text: "声と口" }),
  el("div", { className: "row" }, [
    el("label", { className: "chk" }, [checkbox("mic", false), " マイクで口パク"]),
    el("div", { id: "micmeter", title: "マイクの音の大きさ" }, [el("i")]),
    el("span", { id: "micvowel" }),
  ]),
  el("div", { className: "row", id: "demos", style: "margin-top:6px" }),
];

const faces = (): readonly HTMLElement[] => [
  el("h2", { text: "表情" }),
  el("div", { id: "exprs" }, [
    el("div", { className: "row favs" }),
    el("div", { className: "row more" }),
  ]),
  el("div", { className: "hint" }, [
    el("button", { id: "exprtoggle", className: "ghost", text: "▸ ほかの表情" }),
  ]),
];

const stage = (): readonly HTMLElement[] => [
  el("h2", { text: "背景と配置" }),
  el(
    "div",
    { className: "row", id: "bgs" },
    pipe(
      BACKGROUNDS,
      Arr.map(([bg, title]) => el("button", { className: "sw", data: { bg }, title })),
    ),
  ),
  el("div", { className: "hint" }, [
    "画面をドラッグで位置、ホイールで大きさ。",
    el("button", { id: "viewreset", className: "ghost", text: "配置を戻す" }),
  ]),
];

const section = (
  props: { readonly name: string; readonly className: string; readonly bodyId: string },
  title: readonly (Node | string)[],
  body: readonly HTMLElement[],
): HTMLElement =>
  el("div", { className: props.className, data: { sec: props.name } }, [
    el("button", { className: "sechead" }, title),
    el("div", { className: "secbody", id: props.bodyId }, body),
  ]);

const prefs = (): HTMLElement =>
  section(
    { name: "prefs", className: "sec main", bodyId: "prefs" },
    ["好みに合わせる", el("small", { text: "動き・向きの上限・口" })],
    pipe(
      PREF_BLOCKS,
      Arr.map((id) => el("div", { className: "blk", id })),
    ),
  );

const hairBox = (): HTMLElement =>
  el("label", { className: "chk" }, [checkbox("hair", false), " 髪を表示（外すと、顔の確認用）"]);

const author = (): HTMLElement =>
  section(
    { name: "author", className: "sec", bodyId: "author" },
    ["キャラを作る人向け", el("small", { text: "細かい値と書き出し" })],
    [
      el("div", {
        className: "hint",
        style: "margin-top:0",
        text: "キャラの初期値を決めるための項目です。ふだん使うだけなら、開かなくてかまいません。",
      }),
      el("div", { className: "row", style: "margin-top:8px" }, [hairBox()]),
      section(
        { name: "manual", className: "sec", bodyId: "sliders" },
        ["手で動かす（表情・向き・口）"],
        [],
      ),
      section(
        { name: "tune", className: "sec", bodyId: "tune" },
        ["顔の動き・髪の揺れ（くわしく）"],
        [],
      ),
      el("div", { id: "sections" }),
    ],
  );

const foot = (): readonly HTMLElement[] => [
  el("div", { className: "foot" }, [
    el("button", {
      id: "obsurl",
      className: "wide",
      title: "今の配置・背景・動かし方・好みの値を入れた URL を作ります",
      text: "OBS 用の URL をコピー",
    }),
  ]),
  el("div", { id: "obsmsg", className: "hint" }),
];

/** @hime5 utsushimi.markup.markup */
export interface Markup {
  readonly camera: HTMLVideoElement;
  readonly panel: HTMLElement;
  readonly show: HTMLButtonElement;
}

export const markup = (): Markup => {
  const camera = el("video", { id: "cam" });
  camera.playsInline = true;
  camera.muted = true;
  const panel = el("div", { id: "ui" }, [
    head(),
    ...moving(),
    ...voice(),
    ...faces(),
    ...stage(),
    prefs(),
    author(),
    ...foot(),
  ]);
  const show = el("button", {
    id: "showui",
    title: "パネルを出す（H キーでも切り替え）",
    text: "☰",
  });
  return { camera, panel, show };
};
