import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import type { ExpressionSpec } from "#/entities/rig/index.ts";
import { Screen } from "#/features/keep-settings/index.ts";
import { Branch } from "#/shared/lib/branch.ts";
import type { PanelParts } from "#/widgets/control-panel/model/parts.ts";

import { Dom } from "./dom.ts";

const WANTED = ["通常", "にこ", "笑顔", "照れ", "怒り", "びっくり", "困り", "ウインク"] as const;
const ENOUGH = 5;
const FIRST = 0;
const FALLBACK = 8;
const KEYS = 10;
const STEP = 1;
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

export const Expressions = { wire };
