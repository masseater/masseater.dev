import { describe, expect, it } from "vite-plus/test";

import { libraryOf } from "#/song/index.ts";

import { ideaOf } from "./idea.ts";

/** @hime5 nembrook.idea.test.tunes */
const tunes = [tune({ key: "first", root: 0 }), tune({ key: "raised", root: 3 })];

/** @hime5 nembrook.idea.test.library */
const library = libraryOf({ songs: tunes, hot: {} });

/** @hime5 nembrook.idea.test.text */
const TEXT = "first の上に raised を重ねる";

/** @hime5 nembrook.idea.test.parts */
const PARTS = [
  { key: "first", seconds: 16 },
  { key: "raised", seconds: 16 },
];

describe("an idea turned into a candidate", () => {
  it("stacks the named songs over the first one's chords", () => {
    const idea = ideaOf({ text: TEXT, answer: { kind: "stack", parts: PARTS }, library });

    expect(idea).toMatchObject({
      text: TEXT,
      kind: "stack",
      chords: "first",
      bars: 4,
      clash: 0,
      songs: [
        { key: "first", bar: 8, shift: 1 },
        { key: "raised", bar: 8, shift: -2 },
      ],
    });
  });

  it("joins two songs with the shift that keeps the key", () => {
    const idea = ideaOf({ text: TEXT, answer: { kind: "join", parts: PARTS }, library });

    expect(idea).toMatchObject({
      kind: "join",
      from: { key: "first", bar: 8 },
      to: { key: "raised", bar: 8 },
      shift: -3,
    });
  });

  it("stays text when a song is unknown or only one song is named", () => {
    const unknown = [
      { key: "first", seconds: 16 },
      { key: "missing", seconds: 16 },
    ];

    expect(
      ideaOf({ text: TEXT, answer: { kind: "stack", parts: unknown }, library }),
    ).toStrictEqual({ text: TEXT, kind: "text" });
  });
});
