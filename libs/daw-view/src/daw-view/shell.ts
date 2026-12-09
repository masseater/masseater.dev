import type { Option } from "effect";

import type { Song } from "#/daw-view/contract.ts";
import { initialModel } from "#/daw-view/model.ts";
import type { Model } from "#/daw-view/model.ts";
import { readTheme } from "#/daw-view/theme.ts";
import { createTransport } from "#/daw-view/transport.ts";
import type { Transport } from "#/daw-view/transport.ts";
import { createLoop } from "#/loop.ts";
import type { Loop } from "#/loop.ts";
import { createScroller } from "#/scroller.ts";
import type { Scroller } from "#/scroller.ts";
import { songSeconds } from "#/song/index.ts";
import type { Structure } from "#/song/index.ts";
import { createStore } from "#/store.ts";
import type { Store } from "#/store.ts";

import { partsOf, surfacesOf } from "./parts.ts";
import type { Parts, Surfaces } from "./parts.ts";

/** @hime5 daw-view.shell.scrollers */
export interface Scrollers {
  readonly arrange: Scroller;
  readonly roll: Scroller;
}

/** @hime5 daw-view.shell */
export interface Shell {
  readonly parts: Parts;
  readonly surfaces: Option.Option<Surfaces>;
  readonly scrollers: Scrollers;
  readonly structure: Structure;
  readonly model: Store<Model>;
  readonly transport: Transport;
  readonly loop: Loop;
  readonly signal: AbortSignal;
}

/** @hime5 daw-view.shell.mounting */
export interface Mounting {
  readonly song: Song;
  readonly onLost: () => void;
  readonly signal: AbortSignal;
}

export const shellOf =
  (root: HTMLElement) =>
  ({ song, onLost, signal }: Mounting): Shell => {
    const loop = createLoop();
    const parts = partsOf(root)(song);
    return {
      parts,
      surfaces: surfacesOf(parts),
      scrollers: {
        arrange: createScroller(parts.tracks.scroll),
        roll: createScroller(parts.roll.scroll),
      },
      structure: song,
      model: createStore({ initial: initialModel(song)(readTheme(root)), onChange: loop.kick }),
      transport: createTransport({
        sampleRate: song.sampleRate,
        duration: songSeconds(song),
        onChange: loop.kick,
        onLost,
      }),
      loop,
      signal,
    };
  };
