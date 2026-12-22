import { McpServer } from "@modelcontextprotocol/server";
import type { McpServerFactory } from "@modelcontextprotocol/server";
import { SkillsExtension, memorySkillFiles } from "@modelcontextprotocol/server/ext/skills";
import type { SkillCatalog } from "@modelcontextprotocol/server/ext/skills";
import { run } from "@r_masseater/workers-otel/workers-tracing/effect";
import { Array as Arr, Effect, Record as Rec, Schema, pipe } from "effect";

/** @hime5 mcp-tool-call.server-skills.server-skill */
export type ServerSkill = Readonly<{ name: string; description: string; body: string }>;

/** @hime5 mcp-tool-call.server-skills.skill-file */
const SKILL_FILE = "SKILL.md";

const quoted = Schema.encodeEffect(Schema.fromJsonString(Schema.String));

const entryOf = Effect.fn(function* entryOf({ name, description, body }: ServerSkill) {
  const quotedName = yield* quoted(name);
  const quotedDescription = yield* quoted(description);
  return [
    `${name}/${SKILL_FILE}`,
    `---\nname: ${quotedName}\ndescription: ${quotedDescription}\n---\n\n${body}\n`,
  ] as const;
});

export const skillCatalog = (skills: readonly ServerSkill[]): Promise<SkillCatalog> =>
  pipe(
    skills,
    Arr.map(entryOf),
    (entries) => Effect.all(entries, { concurrency: 1 }),
    Effect.map(Rec.fromEntries),
    Effect.flatMap((files) =>
      Effect.promise(() => SkillsExtension.load(memorySkillFiles(files), { strict: true })),
    ),
    Effect.orDie,
    run,
  );

export const withSkills =
  (info: ConstructorParameters<typeof McpServer>[0], catalog: Promise<SkillCatalog>) =>
  (register: (server: McpServer) => McpServer): McpServerFactory =>
  () =>
    pipe(
      Effect.promise(() => catalog),
      Effect.map((loaded) => register(new McpServer(info, { extensions: [loaded] }))),
      run,
    );
