import { PACKAGE_JSON_FILE } from "@r_masseater/glossary";
import { Array as Arr, Boolean as Bool, Record as Rec, String as Str, pipe } from "effect";

import { kitchenSinkBody, nameLengthOf } from "./kitchen-sink-body.ts";

/** @hime5 monkey-test.hostile-packages.hostile-package */
export type HostilePackage = Readonly<{
  directory: string;
  files: Readonly<Record<string, string>>;
}>;

/** @hime5 monkey-test.hostile-packages.skill */
type Skill = Readonly<{
  fields: Readonly<Record<string, string | readonly string[]>>;
  body: string;
  references: Readonly<Record<string, string>>;
}>;

/** @hime5 monkey-test.hostile-packages.description-run */
const DESCRIPTION_RUN = 200;

/** @hime5 monkey-test.hostile-packages.description-length */
const DESCRIPTION_LENGTH = 1000;

/** @hime5 monkey-test.hostile-packages.type-length */
const TYPE_LENGTH = 150;

/** @hime5 monkey-test.hostile-packages.framework-length */
const FRAMEWORK_LENGTH = 150;

/** @hime5 monkey-test.hostile-packages.version-length */
const VERSION_LENGTH = 60;

/** @hime5 monkey-test.hostile-packages.required-skills */
const REQUIRED_SKILLS = 40;

/** @hime5 monkey-test.hostile-packages.source-length */
const SOURCE_LENGTH = 300;

/** @hime5 monkey-test.hostile-packages.file-name-length */
const FILE_NAME_LENGTH = 150;

/** @hime5 monkey-test.hostile-packages.bulk-skills */
const BULK_SKILLS = 90;

/** @hime5 monkey-test.hostile-packages.bulk-long-every */
const BULK_LONG_EVERY = 7;

/** @hime5 monkey-test.hostile-packages.bulk-name-length */
const BULK_NAME_LENGTH = 60;

/** @hime5 monkey-test.hostile-packages.no-remainder */
const NO_REMAINDER = 0;

/** @hime5 monkey-test.hostile-packages.index-width */
const INDEX_WIDTH = 3;

/** @hime5 monkey-test.hostile-packages.types */
const TYPES = ["core", "sub-skill", "framework", "lifecycle", "composition"];

/** @hime5 monkey-test.hostile-packages.repository */
const REPOSITORY = "git+https://github.com/example/example.git";

const manifestOf = (input: Readonly<{ name: string; version: string }>): string =>
  `{"name":"${input.name}","version":"${input.version}","description":"Hostile package.","repository":{"type":"git","url":"${REPOSITORY}","directory":"pkg"}}`;

const quotedText = (value: string): string => `"${value}"`;

const yamlOf = (value: string | readonly string[]): string =>
  Bool.match(typeof value === "string", {
    onTrue: () => quotedText(String(value)),
    onFalse: () => `[${pipe(Arr.ensure(value), Arr.map(quotedText), Arr.join(", "))}]`,
  });

const frontmatterOf = (fields: Skill["fields"]): string =>
  pipe(
    Rec.toEntries({ description: "A skill.", ...fields }),
    Arr.map(([key, value]) => `${key}: ${yamlOf(value)}`),
    Arr.join("\n"),
  );

const skillFiles = (name: string, skill: Skill): readonly (readonly [string, string])[] => [
  [`skills/${name}/SKILL.md`, `---\n${frontmatterOf(skill.fields)}\n---\n${skill.body}`],
  ...pipe(
    Rec.toEntries(skill.references),
    Arr.map(([file, text]): readonly [string, string] => [`skills/${name}/${file}`, text]),
  ),
];

const packageOf = (
  input: Readonly<{
    directory: string;
    name: string;
    version: string;
    skills: Readonly<Record<string, Skill>>;
  }>,
): HostilePackage => ({
  directory: input.directory,
  files: pipe(
    [
      [PACKAGE_JSON_FILE, manifestOf(input)] as const,
      ...pipe(
        Rec.toEntries(input.skills),
        Arr.flatMap(([name, skill]) => skillFiles(name, skill)),
      ),
    ],
    Rec.fromEntries,
  ),
});

const repeated = (unit: string, count: number): string => Str.repeat(count)(unit);

const longName = (seed: number, letter: string): string => repeated(letter, nameLengthOf(seed));

const hostileSkills = (seed: number): Readonly<Record<string, Skill>> => {
  const body = kitchenSinkBody(seed);
  return {
    [longName(seed, "k")]: {
      fields: {
        description: repeated("L", DESCRIPTION_LENGTH + seed),
        type: "core",
        library_version: repeated("9", VERSION_LENGTH),
        requires: ["missing", ...Arr.makeBy(REQUIRED_SKILLS, (index) => `r${String(index)}`)],
        sources: [`example/example:${repeated("p", SOURCE_LENGTH)}`, "src/**/*.ts"],
      },
      body,
      references: {
        "references/long.md": body,
        [`references/${repeated("f", FILE_NAME_LENGTH)}.md`]: "# A long file name\n\ntext",
        "references/nested/deeper/page.md": "# Nested\n\ntext",
      },
    },
    "kitchen-sink": {
      fields: {
        type: repeated("x", TYPE_LENGTH + seed),
        framework: repeated("f", FRAMEWORK_LENGTH),
      },
      body,
      references: {},
    },
    "empty-body": { fields: { description: "" }, body: "", references: {} },
    "only-heading": { fields: {}, body: "#", references: {} },
    日本語のスキル名: {
      fields: { description: repeated("説明", DESCRIPTION_RUN) },
      body: "# 日本語\n\n本文",
      references: {},
    },
    "emoji-🎉": { fields: {}, body: "text", references: {} },
  };
};

const bulkName = (index: number): string => {
  const number = pipe(String(index), Str.padStart(INDEX_WIDTH, "0"));
  return Bool.match(index % BULK_LONG_EVERY === NO_REMAINDER, {
    onTrue: () => `skill-${number}-${repeated("x", BULK_NAME_LENGTH)}`,
    onFalse: () => `skill-${number}`,
  });
};

const bulkSkills = (): Readonly<Record<string, Skill>> =>
  pipe(
    Arr.makeBy(BULK_SKILLS, (index): readonly [string, Skill] => [
      bulkName(index),
      {
        fields: { type: TYPES[index % TYPES.length] ?? "core" },
        body: `# Skill ${String(index)}\n\ntext\n\n## Heading ${String(index)}\n`,
        references: {},
      },
    ]),
    Rec.fromEntries,
  );

export const hostilePackagesOf = (seed: number): readonly HostilePackage[] => [
  packageOf({
    directory: "hostile",
    name: `@${longName(seed, "s")}/${longName(seed, "n")}`,
    version: "1.0.0",
    skills: hostileSkills(seed),
  }),
  packageOf({
    directory: "bulk",
    name: "bulk-skills",
    version: "10.20.30-beta.1+build.5",
    skills: bulkSkills(),
  }),
  packageOf({
    directory: "plain",
    name: "plain",
    version: "0.0.1",
    skills: {
      one: {
        fields: {},
        body: "# One\n\nHello\n\n```ts\nconst a = 1;\n```\n",
        references: {},
      },
    },
  }),
];
