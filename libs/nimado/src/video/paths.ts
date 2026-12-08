import type { PlatformName } from "./published.ts";

/** @hime5 nimado.paths.data-dir */
export const DATA_DIR = "data";

/** @hime5 nimado.paths.data-worker */
export const DATA_WORKER = "nimado-data";

/** @hime5 nimado.paths.shard-size */
export const SHARD_SIZE = 1000;

/** @hime5 nimado.paths.view-threshold */
export const VIEW_THRESHOLD = 10_000;

/** @hime5 nimado.paths.youtube-retention-days */
export const YOUTUBE_RETENTION_DAYS = 30;

/** @hime5 nimado.paths.meta-path */
export const metaPath = `${DATA_DIR}/meta.json`;

/** @hime5 nimado.paths.table-path */
export const tablePath = `${DATA_DIR}/table.json`;

export const shardOf = (songId: number): number => Math.floor(songId / SHARD_SIZE);

export const shardPath = (shard: number): string => `${DATA_DIR}/songs/${shard.toString()}.json`;

export const daysDir = (platform: PlatformName): string => `${DATA_DIR}/days/${platform}`;

export const dayPath = ({
  platform,
  date,
}: Readonly<{ platform: PlatformName; date: string }>): string =>
  `${daysDir(platform)}/${date}.json`;
