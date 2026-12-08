import { Option, Record as Rec, pipe } from "effect";

import { Screen } from "#/keep-settings/index.ts";
import type { Sections } from "#/keep-settings/index.ts";

import { Dom } from "./dom.ts";

/** @hime5 utsushimi.sections.open */
const OPEN = "open";

/** @hime5 utsushimi.sections.section */
const SECTION = ".sec";

const outerOf = (section: HTMLElement): Option.Option<HTMLElement> =>
  pipe(
    Option.fromNullishOr(section.parentElement),
    Option.flatMapNullishOr((parent) => parent.closest<HTMLElement>(SECTION)),
  );

const openOuter = (section: HTMLElement): void => {
  let outer = outerOf(section);
  while (Option.isSome(outer)) {
    outer.value.classList.add(OPEN);
    outer = outerOf(outer.value);
  }
};

export class SectionState {
  readonly #byUrl: readonly string[];
  readonly #root: HTMLElement;
  #open: Sections;

  public constructor(root: HTMLElement, byUrl: readonly string[]) {
    this.#root = root;
    this.#byUrl = byUrl;
    this.#open = Screen.loadSections();
  }

  public readonly wire = (section: HTMLElement): void => {
    const name = section.dataset["sec"] ?? "";
    const byUrl = this.#byUrl.includes(name);
    section.classList.toggle(OPEN, Option.exists(Rec.get(this.#open, name), (on) => on) || byUrl);
    if (byUrl) {
      openOuter(section);
    }
    Dom.find(section, ".sechead", HTMLElement).addEventListener("click", () => {
      section.classList.toggle(OPEN, !section.classList.contains(OPEN));
      this.#open = { ...this.#open, [name]: section.classList.contains(OPEN) };
      Screen.saveSections(this.#open);
    });
  };

  public readonly add = (name: string, title: string): HTMLElement => {
    const body = Dom.el("div", { className: "secbody" });
    const section = Dom.el("div", { className: "sec", data: { sec: name } }, [
      Dom.el("button", { className: "sechead", text: title }),
      body,
    ]);
    Dom.find(this.#root, "#sections", HTMLElement).append(section);
    this.wire(section);
    return body;
  };
}
