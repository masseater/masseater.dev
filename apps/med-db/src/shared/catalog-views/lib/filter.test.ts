import { describe, expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";

import { VideoSummaryJson } from "#/shared/catalog-views/model/published.ts";

import { filterPeople, filterSongs, filterVideos } from "./filter.ts";

const decodeVideo = Schema.decodeEffect(Schema.fromJsonString(VideoSummaryJson));

/** @hime5 med-db.filter.test.video-fixture */
const videoFixture = decodeVideo(
  '{"id":1,"title":"ニコニコメドレー","kind":"medley","videoId":"sm123","uploader":"投稿者","publishedAt":null,"thumbnailUrl":null,"partCount":3}',
).pipe(Effect.orDie);

/** @hime5 med-db.filter.test.collab-fixture */
const collabFixture = decodeVideo(
  '{"id":2,"title":"合作","kind":"collab","videoId":"sm456","uploader":"投稿者","publishedAt":null,"thumbnailUrl":null,"partCount":3}',
).pipe(Effect.orDie);

/** @hime5 med-db.filter.test.song */
const SONG = { id: 1, title: "曲", artist: "作者", useCount: 1, aliases: ["Alias"] };

/** @hime5 med-db.filter.test.person */
const PERSON = { id: 1, name: "担当者", creditCount: 1, aliases: [] };

describe("filterVideos", () => {
  it.effect("キーワードは大文字小文字を区別せずに題名・動画 ID・投稿者を探す", () =>
    Effect.gen(function* findsByKeyword() {
      const video = yield* videoFixture;
      const collab = yield* collabFixture;

      expect(filterVideos({ keyword: "SM456" })([video, collab])).toStrictEqual([collab]);
    }),
  );

  it.effect("種類で絞り込む", () =>
    Effect.gen(function* filtersByKind() {
      const video = yield* videoFixture;
      const collab = yield* collabFixture;

      expect(filterVideos({ kind: "medley" })([video, collab])).toStrictEqual([video]);
    }),
  );
});

describe("filterSongs", () => {
  it("別名でも曲を見つける", () => {
    expect(filterSongs({ keyword: "alias" })([SONG])).toStrictEqual([SONG]);
  });

  it("キーワードがなければすべて返す", () => {
    expect(filterSongs({})([SONG])).toStrictEqual([SONG]);
  });
});

describe("filterPeople", () => {
  it("名前に当たらない人は返さない", () => {
    expect(filterPeople({ keyword: "曲" })([PERSON])).toStrictEqual([]);
  });
});
