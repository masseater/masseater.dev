import { Stack, dom } from "@masseater.dev/plover/ui";
import { Option } from "effect";

import { deckOf, headerOf } from "./page.ts";
import type { Deck, Header, Heading } from "./page.ts";
import { creditsOf, rollPanel, tracksPanel } from "./panels.ts";
import type { Credit, RollPanel, TracksPanel } from "./panels.ts";

/** @hime5 daw-view.parts */
export interface Parts {
  readonly root: HTMLElement;
  readonly header: Header;
  readonly deck: Deck;
  readonly tracks: TracksPanel;
  readonly roll: RollPanel;
}

/** @hime5 daw-view.parts.surfaces */
export interface Surfaces {
  readonly wave: CanvasRenderingContext2D;
  readonly spectrum: CanvasRenderingContext2D;
  readonly arrange: CanvasRenderingContext2D;
  readonly roll: CanvasRenderingContext2D;
}

/** @hime5 daw-view.parts.content */
export interface Content extends Heading {
  readonly credits: readonly Credit[];
}

export const partsOf =
  (root: HTMLElement) =>
  (content: Content): Parts => {
    const parts = {
      root,
      header: headerOf(content),
      deck: deckOf(),
      tracks: tracksPanel(),
      roll: rollPanel(),
    };
    root.replaceChildren(
      ...root.childNodes,
      Stack(dom("div"), { gap: "md" }).children(
        parts.header.node,
        parts.deck.node,
        parts.tracks.node,
        parts.roll.node,
        creditsOf(content.credits),
      ),
    );
    return parts;
  };

const contextOf = (canvas: HTMLCanvasElement): Option.Option<CanvasRenderingContext2D> =>
  Option.fromNullishOr(canvas.getContext("2d"));

export const surfacesOf = ({ deck, tracks, roll }: Parts): Option.Option<Surfaces> =>
  Option.all({
    wave: contextOf(deck.wave),
    spectrum: contextOf(deck.spectrum),
    arrange: contextOf(tracks.canvas),
    roll: contextOf(roll.canvas),
  });
