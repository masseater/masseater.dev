import { Layer } from "effect";

import { WatchProjects, WatchWork } from "#/entities/project/index.ts";
import { SendRequest } from "#/features/ask-claude/index.ts";
import { GetSongbook } from "#/features/explore-songs/index.ts";
import { InterpretIdea } from "#/features/pitch-idea/index.ts";
import {
  Player,
  StopPlayback,
  TogglePlayback,
  WatchPlayback,
} from "#/features/preview-audio/index.ts";
import { RenderMidi } from "#/features/render-medley/index.ts";
import { ChunkCache, Claude, RenderedAudio, Store, WriteDocs } from "#/shared/api/index.ts";

const platform = Layer.mergeAll(Layer.provideMerge(Store.live, Claude.layer), Player.live).pipe(
  Layer.provideMerge(RenderedAudio.layer),
  Layer.provideMerge(ChunkCache.browser),
);

/** @stability experimental */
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
