import { useEffect } from "react";

export const ANSWER_ID = "answer";
const INTERACTIVE = "button, a, input, textarea";
const FIELD = "input, textarea";
const CHARACTER = 1;
const IME = "Process";

export const focusAnswer = (): void => {
  const input = document.querySelector<HTMLInputElement>(`#${ANSWER_ID}`);
  if (input !== null) {
    input.focus();
  }
};

const isWithin = (event: KeyboardEvent | MouseEvent, selector: string): boolean =>
  event.target instanceof Element && event.target.closest(selector) !== null;

const modified = (event: KeyboardEvent): boolean => event.ctrlKey || event.metaKey || event.altKey;

const producesText = (event: KeyboardEvent): boolean =>
  event.key.length === CHARACTER || event.key === IME || event.isComposing;

const isTyping = (event: KeyboardEvent): boolean => !modified(event) && producesText(event);

const onKey = (event: Event): void => {
  if (event instanceof KeyboardEvent && isTyping(event) && !isWithin(event, FIELD)) {
    focusAnswer();
  }
};

const onTap = (event: Event): void => {
  if (event instanceof MouseEvent && !isWithin(event, INTERACTIVE)) {
    focusAnswer();
  }
};

export const useTypeAnywhere = (): void => {
  useEffect(() => {
    globalThis.addEventListener("keydown", onKey);
    globalThis.addEventListener("click", onTap);
    return (): void => {
      globalThis.removeEventListener("keydown", onKey);
      globalThis.removeEventListener("click", onTap);
    };
  }, []);
};
