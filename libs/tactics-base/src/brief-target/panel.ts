import { Array as Arr, Number as Num, Option, pipe, Record, String as Str } from "effect";

import type { Form } from "#/form.ts";

/** @hime5 tactics-base.panel.card */
export type Card = Readonly<{
  form: Form;
  label: string;
  name: string;
  description: string;
  accent: string;
  go: Option.Option<string>;
}>;

/** @hime5 tactics-base.panel.frame */
export type Frame = Readonly<{ left: number; top: number; width: number; height: number }>;

/** @hime5 tactics-base.panel.placement */
export type Placement =
  | Readonly<{ status: "band"; slide: number; acts: boolean }>
  | Readonly<{ status: "hidden" }>
  | Readonly<{
      status: "window";
      shown: boolean;
      acts: boolean;
      frame: Frame;
      corner: Readonly<{ right: number; bottom: number }>;
    }>;

/** @hime5 tactics-base.panel.handlers */
export type Handlers = Readonly<{ back: () => void; go: (event: MouseEvent) => void }>;

/** @hime5 tactics-base.panel.panel */
export type Panel = Readonly<{
  show: (card: Option.Option<Card>) => void;
  place: (placement: Placement) => void;
  follow: () => void;
  listen: (handlers: Handlers) => () => void;
  dispose: () => void;
}>;

/** @hime5 tactics-base.panel.info */
type Info = Readonly<{
  root: HTMLElement;
  label: HTMLElement;
  name: HTMLElement;
  text: HTMLElement;
  to: HTMLElement;
  toLabel: HTMLElement;
  toValue: HTMLElement;
}>;

/** @hime5 tactics-base.panel.acts */
type Acts = Readonly<{
  root: HTMLElement;
  back: HTMLButtonElement;
  go: HTMLAnchorElement;
  word: HTMLElement;
}>;

/** @hime5 tactics-base.panel.words */
const WORDS = {
  unit: { to: "出撃先", go: "出撃" },
  facility: { to: "行き先", go: "入る" },
  back: "戻る",
} as const;

/** @hime5 tactics-base.panel.keys */
const KEYS = { back: "Esc", go: "Enter" } as const;

/** @hime5 tactics-base.panel.glyph */
const GLYPH = { narrowest: 255, wide: 1, narrow: 0.5, long: 8.5 } as const;

/** @hime5 tactics-base.panel.web-prefix */
const WEB_PREFIX = "www.";

/** @hime5 tactics-base.panel.trailing-slash */
const TRAILING_SLASH = "/";

/** @hime5 tactics-base.panel.none */
const NONE = 0;

/** @hime5 tactics-base.panel.empty */
const EMPTY = "";

const part = <Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  name: string,
  ...children: readonly (Node | string)[]
): HTMLElementTagNameMap[Tag] => {
  const element = document.createElement(tag);
  element.className = `tactics-base-${name}`;
  element.append(...children);
  return element;
};

const buildInfo = (): Info => {
  const label = part("p", "info-label");
  const name = part("h2", "info-name");
  const text = part("p", "info-text");
  const toLabel = part("b", "info-to-label");
  const toValue = part("span", "info-to-value");
  const to = part("p", "info-to", toLabel, toValue);
  const root = part("section", "info", label, name, part("div", "info-rule"), text, to);
  root.hidden = true;
  return { root, label, name, text, to, toLabel, toValue };
};

const buildActs = (): Acts => {
  const word = part("span", "acts-word");
  const go = part("a", "acts-go", part("kbd", "acts-key", KEYS.go), word);
  const back = part("button", "acts-back", part("kbd", "acts-key", KEYS.back), WORDS.back);
  const root = part("div", "acts", back, go);
  back.type = "button";
  root.hidden = true;
  return { root, back, go, word };
};

const widthOf = (letter: string): number => {
  if (Option.getOrElse(Str.codePointAt(NONE)(letter), () => NONE) > GLYPH.narrowest) {
    return GLYPH.wide;
  }
  return GLYPH.narrow;
};

const sizeOf = (name: string): string => {
  if (pipe(Arr.fromIterable(name), Arr.map(widthOf), Num.sumAll) > GLYPH.long) {
    return "small";
  }
  return "large";
};

const withoutWebPrefix = (host: string): string => {
  if (Str.startsWith(WEB_PREFIX)(host)) {
    return Str.slice(WEB_PREFIX.length)(host);
  }
  return host;
};

const withoutTrailingSlash = (pathname: string): string => {
  if (Str.endsWith(TRAILING_SLASH)(pathname)) {
    return Str.slice(NONE, -TRAILING_SLASH.length)(pathname);
  }
  return pathname;
};

const destinationOf = (href: string): string => {
  const url = new URL(href, document.baseURI);
  return `${withoutWebPrefix(url.host)}${withoutTrailingSlash(url.pathname)}${url.hash}`;
};

const fillInfo = (info: Info, card: Card): void => {
  info.root.dataset["form"] = card.form;
  info.root.style.setProperty("--accent", card.accent);
  info.label.textContent = card.label;
  info.name.textContent = card.name;
  info.name.dataset["size"] = sizeOf(card.name);
  info.text.textContent = card.description;
  info.toLabel.textContent = WORDS[card.form].to;
  info.to.hidden = Option.isNone(card.go);
  info.toValue.textContent = pipe(
    card.go,
    Option.map(destinationOf),
    Option.getOrElse(() => EMPTY),
  );
};

const fillActs = (acts: Acts, card: Card): void => {
  acts.root.dataset["form"] = card.form;
  acts.word.textContent = WORDS[card.form].go;
  acts.go.hidden = Option.isNone(card.go);
  acts.go.removeAttribute("href");
  for (const href of Option.toArray(card.go)) {
    acts.go.href = href;
  }
};

const announcementOf = (card: Card): string => `${card.name}（${card.label}） ${card.description}`;

const placeBand = (info: Info, acts: Acts, placement: Placement): void => {
  if (placement.status === "band") {
    info.root.hidden = placement.slide <= NONE;
    info.root.style.setProperty("--slide", String(placement.slide));
    acts.root.hidden = !placement.acts;
  }
};

const placeWindow = (info: Info, acts: Acts, placement: Placement): void => {
  if (placement.status === "window") {
    info.root.hidden = !placement.shown;
    acts.root.hidden = !placement.acts;
    for (const [edge, length] of Record.toEntries(placement.frame)) {
      info.root.style.setProperty(`--frame-${edge}`, `${length}px`);
    }
    for (const [edge, length] of Record.toEntries(placement.corner)) {
      acts.root.style.setProperty(`--corner-${edge}`, `${length}px`);
    }
  }
};

export const createPanel = (host: HTMLElement): Panel => {
  const info = buildInfo();
  const acts = buildActs();
  const live = part("p", "live");
  live.setAttribute("aria-live", "polite");
  host.append(info.root, acts.root, live);
  return {
    listen: ({ back, go }) => {
      acts.back.addEventListener("click", back);
      acts.go.addEventListener("click", go);
      return () => {
        acts.back.removeEventListener("click", back);
        acts.go.removeEventListener("click", go);
      };
    },
    show: (card): void => {
      live.textContent = pipe(
        card,
        Option.map(announcementOf),
        Option.getOrElse(() => EMPTY),
      );
      for (const shown of Option.toArray(card)) {
        fillInfo(info, shown);
        fillActs(acts, shown);
      }
    },
    place: (placement): void => {
      info.root.hidden = true;
      acts.root.hidden = true;
      placeBand(info, acts, placement);
      placeWindow(info, acts, placement);
    },
    follow: (): void => {
      if (acts.go.hidden === false) {
        acts.go.click();
      }
    },
    dispose: (): void => {
      info.root.remove();
      acts.root.remove();
      live.remove();
    },
  };
};
