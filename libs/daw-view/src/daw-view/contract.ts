import type { Heading } from "#/daw-view/page.ts";
import type { Credit } from "#/daw-view/panels.ts";
import type { Mixer } from "#/live/index.ts";
import type { Samples } from "#/samples.ts";
import type { Structure, Take } from "#/song/index.ts";

import type { Mixdown } from "./mix.ts";
import type { Tape } from "./tape.ts";

/** @hime5 daw-view.contract.progress */
export interface Progress {
  readonly share: number;
  readonly label: string;
  readonly take: Take;
}

/** @hime5 daw-view.contract.render-session */
export interface RenderSession {
  readonly samples: Samples;
  readonly report: (progress: Progress) => void;
  readonly signal: AbortSignal;
}

/** @hime5 daw-view.contract.live-mix */
export interface LiveMix {
  readonly tracks: readonly string[];
  readonly worklet: string;
  readonly init: unknown;
  readonly transfer: readonly ArrayBuffer[];
  readonly tape?: Tape;
  readonly mixers?: Readonly<Record<string, Mixer>>;
}

/** @hime5 daw-view.contract.rendered */
export interface Rendered extends Mixdown {
  readonly take: Take;
  readonly live?: LiveMix;
}

/** @hime5 daw-view.contract.song */
export interface Song extends Structure, Heading {
  readonly credits: readonly Credit[];
  readonly samples: Readonly<Record<string, string>>;
  readonly sampleRate: number;
  readonly render: (session: RenderSession) => Promise<Rendered>;
}
