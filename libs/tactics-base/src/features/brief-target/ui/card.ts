import { Option } from "effect";

export type Card = Readonly<{
  label: string;
  name: string;
  description: string;
  accent: string;
  go: Option.Option<Readonly<{ href: string; action: string }>>;
}>;

export type CardView = Readonly<{
  show: (card: Option.Option<Card>) => void;
  follow: () => void;
  dispose: () => void;
}>;

type Parts = Readonly<{
  root: HTMLElement;
  label: HTMLElement;
  name: HTMLElement;
  description: HTMLElement;
  go: HTMLAnchorElement;
}>;

const part = <Tag extends keyof HTMLElementTagNameMap>(
  tag: Tag,
  name: string,
): HTMLElementTagNameMap[Tag] => {
  const element = document.createElement(tag);
  element.className = `tactics-base-card-${name}`;
  return element;
};

const build = (host: HTMLElement): Parts => {
  const parts = {
    root: part("aside", "root"),
    label: part("p", "label"),
    name: part("h2", "name"),
    description: part("p", "description"),
    go: part("a", "go"),
  };
  parts.root.setAttribute("aria-live", "polite");
  parts.root.hidden = true;
  parts.root.append(parts.label, parts.name, parts.description, parts.go);
  host.append(parts.root);
  return parts;
};

const fill = (parts: Parts, card: Card): void => {
  parts.root.style.setProperty("--accent", card.accent);
  parts.label.textContent = card.label;
  parts.name.textContent = card.name;
  parts.description.textContent = card.description;
  parts.go.hidden = Option.isNone(card.go);
  if (Option.isSome(card.go)) {
    parts.go.href = card.go.value.href;
    parts.go.textContent = `${card.go.value.action} → ${card.go.value.href}`;
  }
};

export const createCard = (host: HTMLElement): CardView => {
  const parts = build(host);
  return {
    show: (card) => {
      parts.root.hidden = Option.isNone(card);
      if (Option.isSome(card)) {
        fill(parts, card.value);
      }
    },
    follow: () => {
      if (parts.root.hidden === false && parts.go.hidden === false) {
        parts.go.click();
      }
    },
    dispose: () => {
      parts.root.remove();
    },
  };
};
