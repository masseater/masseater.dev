/** @hime5 daw-view.live.player.mixer */
export interface Mixer {
  readonly volumeDecibels: number;
  readonly pan: number;
  readonly muted: boolean;
}

/** @hime5 daw-view.live.player.mix-message */
export interface MixMessage {
  readonly play?: number;
  readonly stop?: true;
  readonly mixers?: readonly Mixer[];
}

/** @hime5 daw-view.live.player.mix-player */
export interface MixPlayer {
  readonly msg: (message: MixMessage) => void;
  readonly render: (left: Float32Array, right: Float32Array, frames: number) => number;
}

/** @hime5 daw-view.live.player.track-block */
export interface TrackBlock {
  readonly channels: number;
  readonly scale: number;
  readonly data: Int16Array;
}

/** @hime5 daw-view.live.player.tape-source */
export interface TapeSource {
  readonly frames: number;
  readonly block: (index: number) => readonly TrackBlock[];
}

/** @hime5 daw-view.live.player.player-setup */
export interface PlayerSetup {
  readonly init: unknown;
  readonly sampleRate: number;
  readonly tape: TapeSource;
}

/** @hime5 daw-view.live.player.player-factory */
export type PlayerFactory = (setup: PlayerSetup) => MixPlayer;
