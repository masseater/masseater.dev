import { expect, it } from "@effect/vitest";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { Array as Arr, Effect, Schema, identity, pipe } from "effect";

import { skillCatalog, withSkills } from "./server-skills.ts";

const encodeJson = Schema.encodeEffect(Schema.fromJsonString(Schema.Unknown));

/** @hime5 mcp-tool-call.server-skills.test.catalog */
const catalog = skillCatalog([
  {
    name: "sample-server",
    description: "How to use the sample server.",
    body: "# Sample\n\nCall a first.",
  },
]);

it.effect("カタログは SKILL.md の name を保つ", () =>
  Effect.gen(function* listed() {
    const { entries } = yield* Effect.promise(() => catalog);

    expect(
      pipe(
        entries,
        Arr.map(({ frontmatter }) => frontmatter.name),
      ),
    ).toStrictEqual(["sample-server"]);
  }),
);

it.effect("サーバーはカタログのスキルを配る", () =>
  Effect.gen(function* served() {
    const body = yield* encodeJson({ jsonrpc: "2.0", id: 1, method: "skills/list" });
    const response = yield* Effect.promise(() =>
      createMcpHandler(withSkills({ name: "sample", version: "0.0.0" }, catalog)(identity)).fetch(
        new Request("https://sample.example/mcp", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            accept: "application/json, text/event-stream",
          },
          body,
        }),
      ),
    );

    const text = yield* Effect.promise(() => response.text());

    expect(text).toContain("skill://sample-server/SKILL.md");
  }),
);

it.effect("説明にコロンと空白を含んでもカタログを読み込める", () =>
  Effect.gen(function* colon() {
    const { entries } = yield* Effect.promise(() =>
      skillCatalog([
        {
          name: "colon-server",
          description: 'How to use it: requests, schedules and "quotes" # not a comment',
          body: "# Colon",
        },
      ]),
    );

    expect(
      pipe(
        entries,
        Arr.map(({ frontmatter }) => frontmatter.description),
      ),
    ).toStrictEqual(['How to use it: requests, schedules and "quotes" # not a comment']);
  }),
);
