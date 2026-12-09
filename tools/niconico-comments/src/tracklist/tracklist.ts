import { Array as Arr, String as Str, pipe } from "effect";

/** @hime5 niconico-comments.tracklist.nico-comment */
export type NicoComment = Readonly<{ no: number; vposMs: number; body: string }>;

/** @hime5 niconico-comments.tracklist.candidate */
export type Candidate = Readonly<{ no: number; vposMs: number; stamps: number; body: string }>;

/** @hime5 niconico-comments.tracklist.timestamp */
const TIMESTAMP = /(?<![\d:])(?:\d{1,2}:)?\d{1,2}:\d{2}(?![\d:])/gu;

/** @hime5 niconico-comments.tracklist.min-stamps */
const MIN_STAMPS = 4;

/** @hime5 niconico-comments.tracklist.max-body */
const MAX_BODY = 2000;

/** @hime5 niconico-comments.tracklist.from-start */
const FROM_START = 0;

const stampsOf = (body: string): number => Arr.fromIterable(Str.matchAll(TIMESTAMP)(body)).length;

export const candidatesOf = (comments: readonly NicoComment[]): readonly Candidate[] =>
  pipe(
    comments,
    Arr.map(({ no, vposMs, body }) => ({
      no,
      vposMs,
      stamps: stampsOf(body),
      body: Str.slice(FROM_START, MAX_BODY)(body),
    })),
    Arr.filter(({ stamps }) => stamps >= MIN_STAMPS),
  );
