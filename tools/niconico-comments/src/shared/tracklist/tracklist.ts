import { Array as Arr, String as Str, pipe } from "effect";

export type NicoComment = Readonly<{ no: number; vposMs: number; body: string }>;

export type Candidate = Readonly<{ no: number; vposMs: number; stamps: number; body: string }>;

const TIMESTAMP = /(?<![\d:])(?:\d{1,2}:)?\d{1,2}:\d{2}(?![\d:])/gu;
const MIN_STAMPS = 4;
const MAX_BODY = 2000;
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
