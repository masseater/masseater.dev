import { entryDates } from "@masseater.dev/entry-markdown/git-date";
import type { Dates } from "@masseater.dev/entry-markdown/git-date";
import { runMain } from "@r_masseater/node-repo/node-main";
import { groupsOf } from "@r_masseater/node-repo/text";
import {
  Array as Arr,
  Effect,
  FileSystem,
  Option,
  Path,
  Schema,
  String as Str,
  Struct,
  pipe,
} from "effect";
import type { PlatformError } from "effect/PlatformError";
import { parse, stringify } from "yaml";

import { Frontmatter } from "#/entry/index.server.ts";

/** @hime5 portfolio.standard-site-command.source-dir */
const SOURCE_DIR = "content/slogs";

/** @hime5 portfolio.standard-site-command.output-dir */
const OUTPUT_DIR = "node_modules/.cache/standard-site/slogs";

/** @hime5 portfolio.standard-site-command.frontmatter */
const FRONTMATTER = /^---\n(?<yaml>[\s\S]*?)\n---\n(?<body>[\s\S]*)$/u;

/** @hime5 portfolio.standard-site-command.blog-frontmatter */
const BlogFrontmatter = Schema.Struct(Struct.omit(Frontmatter.fields, ["date", "updated"]));

const decodeFrontmatter = Schema.decodeUnknownEffect(BlogFrontmatter);

const taggedError = Schema.TaggedError;

class MissingFrontmatter extends taggedError<
  MissingFrontmatter,
  { readonly brand: unique symbol }
>()("MissingFrontmatter", { file: Schema.String }) {}

/** @hime5 portfolio.standard-site-command.parts */
type Parts = Readonly<{ yaml: string; body: string }>;

const split = (file: string, text: string): Effect.Effect<Parts, MissingFrontmatter> =>
  pipe(
    groupsOf(FRONTMATTER)(text),
    Option.map((groups) => ({ yaml: groups["yaml"] ?? "", body: groups["body"] ?? "" })),
    Effect.fromOption,
    Effect.mapError(() => MissingFrontmatter.make({ file })),
  );

type Blog = typeof BlogFrontmatter.Type;

const isPublic = ({ published, stage }: Blog): boolean => published && stage !== "idea";

const render = (frontmatter: Blog, { date, updated }: Dates, body: string): string =>
  `---\n${stringify(
    {
      title: frontmatter.title,
      description: frontmatter.description,
      tags: frontmatter.tags,
      publishDate: date,
      updatedAt: updated,
    },
    { lineWidth: 0 },
  )}---\n${body}`;

const stage = (
  file: string,
): Effect.Effect<
  boolean,
  MissingFrontmatter | Schema.SchemaError | PlatformError,
  FileSystem.FileSystem | Path.Path
> =>
  Effect.gen(function* stageBlog() {
    const fileSystem = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const source = path.join(SOURCE_DIR, file);
    const { yaml, body } = yield* fileSystem
      .readFileString(source)
      .pipe(Effect.flatMap((text) => split(file, text)));
    const frontmatter = yield* decodeFrontmatter(parse(yaml));
    if (!isPublic(frontmatter)) {
      return false;
    }
    const dates = yield* entryDates(source);
    yield* fileSystem.writeFileString(
      path.join(OUTPUT_DIR, file),
      render(frontmatter, dates, body),
    );
    return true;
  });

/** @hime5 portfolio.standard-site-command.program */
const program = Effect.gen(function* stageBlogs() {
  const fileSystem = yield* FileSystem.FileSystem;
  yield* fileSystem.remove(OUTPUT_DIR, { recursive: true, force: true });
  yield* fileSystem.makeDirectory(OUTPUT_DIR, { recursive: true });
  const entries = yield* fileSystem.readDirectory(SOURCE_DIR);
  const files = pipe(entries, Arr.filter(Str.endsWith(".md")));
  const staged = yield* Effect.all(pipe(files, Arr.map(stage)), { concurrency: "unbounded" });
  const count = pipe(staged, Arr.filter(Boolean)).length;
  yield* Effect.logInfo("standard-site.staged").pipe(Effect.annotateLogs({ count }));
});

export const runStandardSite = (): void => {
  program.pipe(Effect.withSpan("standard-site.stage"), Effect.scoped, runMain("standard-site"));
};
