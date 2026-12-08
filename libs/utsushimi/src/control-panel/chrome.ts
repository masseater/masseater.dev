import { Array as Arr, Duration, Effect, Fiber, Option, String as Str, pipe } from "effect";

import type { PanelParts } from "#/control-panel/parts.ts";

import { Dom } from "./dom.ts";

/** @hime5 utsushimi.chrome.backgrounds */
const BACKGROUNDS = ["room", "dark", "white", "green", "transparent"] as const;

/** @hime5 utsushimi.chrome.background-class */
const BACKGROUND_CLASS = /bg-\w+/u;

/** @hime5 utsushimi.chrome.peek-millis */
const PEEK_MILLIS = 2500;

/** @hime5 utsushimi.chrome.peek */
const PEEK = Duration.millis(PEEK_MILLIS);

/** @hime5 utsushimi.chrome.keys */
const KEYS = 10;

/** @hime5 utsushimi.chrome.shift */
const SHIFT = 9;

/** @hime5 utsushimi.chrome.digit */
const DIGIT = /^\d$/u;

/** @hime5 utsushimi.chrome.typing */
const TYPING = new Set(["TEXTAREA", "SELECT"]);

/** @hime5 utsushimi.chrome.free-inputs */
const FREE_INPUTS = new Set(["range", "checkbox"]);

const setBackground = (root: ParentNode, background: string): void => {
  const known = pipe(
    BACKGROUNDS,
    Arr.some((each) => each === background),
  );
  if (!known) {
    return;
  }
  document.body.className = pipe(
    document.body.className,
    Str.replace(BACKGROUND_CLASS, `bg-${background}`),
  );
  for (const button of Dom.all(root, "#bgs button", HTMLElement)) {
    button.classList.toggle("on", button.dataset["bg"] === background);
  }
};

const wireBackgrounds = (root: ParentNode): void => {
  for (const button of Dom.all(root, "#bgs button", HTMLElement)) {
    button.addEventListener("click", () => {
      setBackground(root, button.dataset["bg"] ?? "");
    });
  }
  setBackground(root, "room");
};

const toggleUi = (): void => {
  document.body.classList.toggle("noui");
};

/** @hime5 utsushimi.chrome.unpeek */
const unpeek = pipe(
  Effect.sleep(PEEK),
  Effect.andThen(
    Effect.sync(() => {
      document.body.classList.remove("peek");
    }),
  ),
);

const wirePeek = (): void => {
  let hide = Option.none<Fiber.Fiber<void>>();
  globalThis.addEventListener("mousemove", () => {
    if (!document.body.classList.contains("noui")) {
      return;
    }
    document.body.classList.add("peek");
    for (const fiber of Option.toArray(hide)) {
      Effect.runFork(fiber.pipe(Fiber.interrupt));
    }
    hide = pipe(unpeek, Effect.runFork, Option.some);
  });
};

const typing = (target: EventTarget | null): boolean => {
  if (target instanceof HTMLInputElement) {
    return !FREE_INPUTS.has(target.type);
  }
  return target instanceof HTMLElement && TYPING.has(target.tagName);
};

const held = (event: KeyboardEvent): boolean =>
  event.ctrlKey || event.altKey || event.metaKey || typing(event.target);

const pressDigit = (parts: PanelParts, root: ParentNode, key: string): void => {
  const found = pipe(
    Dom.all(root, "#exprs .favs button", HTMLElement),
    Arr.get((Number(key) + SHIFT) % KEYS),
  );
  for (const button of Option.toArray(found)) {
    parts.director.express(button.dataset["name"] ?? "");
  }
};

const press = (parts: PanelParts, root: ParentNode, key: string): void => {
  if (Str.toLowerCase(key) === "h") {
    toggleUi();
    return;
  }
  if (DIGIT.test(key)) {
    pressDigit(parts, root, key);
  }
};

const wireKeys = (parts: PanelParts, root: ParentNode): void => {
  globalThis.addEventListener("keydown", (event) => {
    if (!held(event)) {
      press(parts, root, event.key);
    }
  });
};

const wireHide = (root: ParentNode): void => {
  Dom.find(root, "#hide", HTMLElement).addEventListener("click", toggleUi);
  Dom.find(document, "#showui", HTMLElement).addEventListener("click", toggleUi);
};

const wire =
  (parts: PanelParts) =>
  (root: ParentNode): void => {
    Dom.find(root, "#modelname", HTMLElement).textContent = parts.model;
    wireBackgrounds(root);
    wireHide(root);
    wirePeek();
    wireKeys(parts, root);
    for (const background of Option.toArray(parts.query.bg)) {
      setBackground(root, background);
    }
    if (parts.query.pure) {
      document.body.classList.add("noui", "pure");
    }
  };

/** @hime5 utsushimi.chrome.chrome */
export const Chrome = { wire };
