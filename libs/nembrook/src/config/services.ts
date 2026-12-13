import { Layer } from "effect";

import {
  chunkCacheBrowser,
  claudeLayer,
  renderedAudioLayer,
  storeLive,
  writeDocsLayer,
} from "#/api/index.ts";
import { sendRequestLayer } from "#/ask-claude/index.ts";
import { getSongbookLive } from "#/explore-songs/index.ts";
import { interpretIdeaLayer } from "#/pitch-idea/index.ts";
import {
  playerLive,
  stopPlaybackLayer,
  togglePlaybackLayer,
  watchPlaybackLayer,
} from "#/preview-audio/index.ts";
import { watchProjectsLayer, watchWorkLayer } from "#/project/index.ts";
import { renderMidiLive } from "#/render-medley/index.ts";

/** @hime5 nembrook.services.platform */
const platform = Layer.mergeAll(Layer.provideMerge(storeLive, claudeLayer), playerLive).pipe(
  Layer.provideMerge(renderedAudioLayer),
  Layer.provideMerge(chunkCacheBrowser),
);

/**
 * @hime5 nembrook.services.services
 * @stability experimental
 */
export const services = Layer.mergeAll(
  watchProjectsLayer,
  watchWorkLayer,
  writeDocsLayer,
  sendRequestLayer,
  interpretIdeaLayer,
  getSongbookLive,
  watchPlaybackLayer,
  togglePlaybackLayer,
  stopPlaybackLayer,
  renderMidiLive,
).pipe(Layer.provide(platform));
