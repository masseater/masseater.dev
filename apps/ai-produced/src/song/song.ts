import type { Credit } from "@masseater.dev/daw-view";
import type { LocalizedText } from "@masseater.dev/plover";

import { messages } from "#/messages.ts";

/** @hime5 ai-produced.song.work */
export type Work = Readonly<{
  title: string;
  style: string;
  tempo: number;
  length: string;
  key: string;
  description: string;
  released: string;
  credits: readonly Credit[];
}>;

/** @hime5 ai-produced.song.song */
export type Song = Work &
  Readonly<{
    slug: string;
    thumbnail: string;
  }>;

/** @hime5 ai-produced.song.thumbnail */
export const THUMBNAIL = { width: 1600, height: 900 } as const;

export const factsOf = ({ style, tempo, length, key }: Work): readonly string[] => [
  style,
  `${tempo} BPM`,
  length,
  key,
];

/** @stability experimental */
export const summaryOf = ({ style, tempo, length }: Work): LocalizedText =>
  messages.text("summary", { style, tempo, length });
