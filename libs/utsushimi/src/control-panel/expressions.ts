import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import { Branch } from "#/branch.ts";
import type { PanelParts } from "#/control-panel/parts.ts";
import { Screen } from "#/keep-settings/index.ts";
import type { ExpressionSpec } from "#/rig/index.ts";

import { Dom } from "./dom.ts";

/** @hime5 utsushimi.expressions.expression */
export const EXPRESSION = {
  normal: "通常",
  smile: "にこ",
  laugh: "笑顔",
  yay: "わーい",
  grin: "にしし",
  smirk: "にやり",
  wink: "ウインク",
  closedEyes: "閉じ目",
  surprised: "びっくり",
  blank: "ぽかん",
  stare: "ジト目",
  angry: "怒り",
  troubled: "困り",
  catMouth: "ω",
  shy: "照れ",
  scorn: "蔑む",
  pale: "青ざめ",
  heart: "ハート",
  sparkle: "キラキラ",
  dizzy: "ぐるぐる",
  dark: "闇",
  tehe: "てへ",
} as const;

const WANTED = [
  EXPRESSION.normal,
  EXPRESSION.smile,
  EXPRESSION.laugh,
  EXPRESSION.shy,
  EXPRESSION.angry,
  EXPRESSION.surprised,
  EXPRESSION.troubled,
  EXPRESSION.wink,
] as const;

/** @hime5 utsushimi.expressions.enough */
const ENOUGH = 5;

/** @hime5 utsushimi.expressions.first */
const FIRST = 0;

/** @hime5 utsushimi.expressions.fallback */
const FALLBACK = 8;

/** @hime5 utsushimi.expressions.keys */
const KEYS = 10;

/** @hime5 utsushimi.expressions.step */
const STEP = 1;

/** @hime5 utsushimi.expressions.needs-own */
const NEEDS_OWN = /ハート|しいたけ|ぐるぐる/u;

const usable =
  (have: ReadonlySet<string>) =>
  (spec: ExpressionSpec): boolean => {
    const diffs = spec.diffs ?? [];
    return (
      !Arr.isReadonlyArrayNonEmpty(diffs) ||
      (pipe(
        diffs,
        Arr.some((diff) => have.has(diff)),
      ) &&
        pipe(
          diffs,
          Arr.every((diff) => !NEEDS_OWN.test(diff) || have.has(diff)),
        ))
    );
  };

const namesOf = (parts: PanelParts): readonly string[] => {
  const have = new Set(parts.diffKeys);
  return pipe(parts.director.expression.table, Rec.filter(usable(have)), Rec.keys);
};

const favouritesOf = (names: readonly string[]): readonly string[] => {
  const wanted = pipe(
    WANTED,
    Arr.filter((name) => names.includes(name)),
  );
  return Branch.pick(wanted.length >= ENOUGH, wanted, names.slice(FIRST, FALLBACK));
};

const add =
  (parts: PanelParts, root: HTMLElement) =>
  (name: string, key: string): void => {
    const button = Dom.el("button", { text: name, data: { name } });
    if (key !== "") {
      button.append(Dom.el("kbd", { text: key }));
      button.title = `数字キー ${key} でも切り替え`;
    }
    button.addEventListener("click", () => {
      parts.director.express(name);
    });
    root.append(button);
  };

const keyOf = (index: number): string =>
  Branch.pick(index < KEYS, String((index + STEP) % KEYS), "");

const wireToggle = (root: ParentNode, rest: number): void => {
  const holder = Dom.find(root, "#exprs", HTMLElement);
  const toggle = Dom.find(root, "#exprtoggle", HTMLElement);
  let open = Screen.loadExprsOpen();
  const show = (): void => {
    holder.classList.toggle("open", open);
    toggle.textContent = Branch.pick(open, "▾ ほかの表情を閉じる", `▸ ほかの表情（${rest}）`);
  };
  toggle.addEventListener("click", () => {
    open = !open;
    Screen.saveExprsOpen(open);
    show();
  });
  if (rest === FIRST) {
    for (const parent of Option.toArray(Option.fromNullishOr(toggle.parentElement))) {
      parent.style.display = "none";
    }
  }
  show();
};

const markOf =
  (root: ParentNode) =>
  (name: string): void => {
    for (const button of Dom.all(root, "#exprs button", HTMLElement)) {
      button.classList.toggle("on", button.dataset["name"] === name);
    }
  };

const addFavourites = (
  parts: PanelParts,
  root: ParentNode,
  favourites: readonly string[],
): void => {
  const addFavourite = add(parts, Dom.find(root, "#exprs .favs", HTMLElement));
  for (const [index, name] of favourites.entries()) {
    addFavourite(name, keyOf(index));
  }
};

const wire =
  (parts: PanelParts) =>
  (root: ParentNode): void => {
    const names = namesOf(parts);
    const favourites = favouritesOf(names);
    addFavourites(parts, root, favourites);
    const rest = pipe(
      names,
      Arr.filter((name) => !favourites.includes(name)),
    );
    const addMore = add(parts, Dom.find(root, "#exprs .more", HTMLElement));
    for (const name of rest) {
      addMore(name, "");
    }
    wireToggle(root, rest.length);
    parts.director.watchExpression(markOf(root));
  };

/** @hime5 utsushimi.expressions.expressions */
export const Expressions = { wire };
