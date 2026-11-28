import { describe, expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";

import { VideoSummaryJson } from "#/entities/catalog/model/published.ts";

import { filterVideos, searchCatalog } from "./filter.ts";

const decodeVideo = Schema.decodeEffect(Schema.fromJsonString(VideoSummaryJson));

const videoFixture = decodeVideo(
  '{"id":1,"title":"ニコニコメドレー","kind":"medley","videoId":"sm123","uploader":"投稿者","publishedAt":null,"thumbnailUrl":null,"partCount":3}',
).pipe(Effect.orDie);

const collabFixture = decodeVideo(
  '{"id":2,"title":"合作","kind":"collab","videoId":"sm456","uploader":"投稿者","publishedAt":null,"thumbnailUrl":null,"partCount":3}',
).pipe(Effect.orDie);

const SONG = { id: 1, title: "曲", artist: "作者", useCount: 1, aliases: ["Alias"] };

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

describe("searchCatalog", () => {
  it.effect("別名でも曲を見つける", () =>
    Effect.gen(function* findsAlias() {
      const video = yield* videoFixture;
      expect(
        searchCatalog({ keyword: "alias" })({ songs: [SONG], videos: [video], people: [PERSON] }),
      ).toStrictEqual({ songs: [SONG], videos: [], people: [] });
    }),
  );

  it.effect("キーワードが空なら何も返さない", () =>
    Effect.gen(function* returnsNothing() {
      const video = yield* videoFixture;
      expect(
        searchCatalog({ keyword: " " })({ songs: [SONG], videos: [video], people: [PERSON] }),
      ).toStrictEqual({ songs: [], videos: [], people: [] });
    }),
  );
});
