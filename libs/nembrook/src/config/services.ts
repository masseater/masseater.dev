import { Layer } from "effect";

import { ChunkCache, Claude, RenderedAudio, Store, WriteDocs } from "#/api/index.ts";
import { SendRequest } from "#/ask-claude/index.ts";
import { GetSongbook } from "#/explore-songs/index.ts";
import { InterpretIdea } from "#/pitch-idea/index.ts";
import { Player, StopPlayback, TogglePlayback, WatchPlayback } from "#/preview-audio/index.ts";
import { WatchProjects, WatchWork } from "#/project/index.ts";
import { RenderMidi } from "#/render-medley/index.ts";

/** @hime5 nembrook.services.platform */
const platform = Layer.mergeAll(Layer.provideMerge(Store.live, Claude.layer), Player.live).pipe(
  Layer.provideMerge(RenderedAudio.layer),
  Layer.provideMerge(ChunkCache.browser),
);

/**
 * @hime5 nembrook.services.services
 * @stability experimental
 */
export const services = Layer.mergeAll(
  WatchProjects.layer,
  WatchWork.layer,
  WriteDocs.layer,
  SendRequest.layer,
  InterpretIdea.layer,
  GetSongbook.live,
  WatchPlayback.layer,
  TogglePlayback.layer,
  StopPlayback.layer,
  RenderMidi.live,
).pipe(Layer.provide(platform));
