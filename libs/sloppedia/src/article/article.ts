import {
  Array as Arr,
  DateTime,
  Effect,
  Option,
  Order,
  Record as Rec,
  Schema,
  String as Str,
  pipe,
} from "effect";

const isIsoDate = (value: string): boolean =>
  Option.exists(DateTime.make(value), (dateTime) => DateTime.formatIsoDateUtc(dateTime) === value);

/** @hime5 sloppedia.article.date-string-schema */
const DateString = Schema.String.check(
  Schema.makeFilter(isIsoDate, { identifier: "IsoDate", description: "a YYYY-MM-DD date" }),
);

/** @hime5 sloppedia.article.infobox-row-schema */
export const InfoboxRowSchema = Schema.Struct({
  label: Schema.String,
  value: Schema.String,
  href: Schema.optionalKey(Schema.String),
});

/** @hime5 sloppedia.article.tags-schema */
const Tags = Schema.Array(Schema.String).pipe(Schema.withDecodingDefaultKey(Effect.succeed([])));

/** @hime5 sloppedia.article.infobox-schema */
const Infobox = Schema.Array(InfoboxRowSchema).pipe(
  Schema.withDecodingDefaultKey(Effect.succeed([])),
);

/** @hime5 sloppedia.article.frontmatter-schema */
export const Frontmatter = Schema.Struct({
  title: Schema.String,
  description: Schema.String,
  date: DateString,
  updated: DateString,
  tags: Tags,
  published: Schema.Boolean,
  infobox: Infobox,
});

export const frontmatterSchema = (): typeof Frontmatter => Frontmatter;

export type InfoboxRow = typeof InfoboxRowSchema.Type;

/** @hime5 sloppedia.article.article-schema */
export const ArticleSchema = Schema.Struct({
  slug: Schema.String,
  title: Schema.String,
  description: Schema.String,
  date: DateString,
  updated: DateString,
  tags: Schema.Array(Schema.String),
  infobox: Schema.Array(InfoboxRowSchema),
});

export const articleSchema = (): typeof ArticleSchema => ArticleSchema;

export type Article = typeof ArticleSchema.Type;

const decodeFrontmatter = Schema.decodeUnknownEffect(Frontmatter);

const withoutMarkdownExtension = (name: string): string => {
  if (Str.endsWith(".mdx")(name)) {
    return Str.takeLeft(name.length - ".mdx".length)(name);
  }
  if (Str.endsWith(".md")(name)) {
    return Str.takeLeft(name.length - ".md".length)(name);
  }
  return name;
};

const slugOf = (path: string): string =>
  pipe(
    Str.split(path, "/"),
    Arr.last,
    Option.getOrElse(() => path),
    withoutMarkdownExtension,
  );

const articleOf = ([path, frontmatter]: readonly [string, unknown]): Effect.Effect<
  Option.Option<Article>,
  Schema.SchemaError
> =>
  decodeFrontmatter(frontmatter).pipe(
    Effect.map(({ published, title, description, date, updated, tags, infobox }) =>
      Option.liftPredicate(
        { slug: slugOf(path), title, description, date, updated, tags, infobox },
        () => published,
      ),
    ),
  );

export const newestFirst = <Item extends Article>(articles: readonly Item[]): readonly Item[] =>
  Arr.sortWith(articles, ({ date }) => date, Order.flip(Order.String));

export const articlesOf = (
  frontmatters: Readonly<Record<string, unknown>>,
): Effect.Effect<readonly Article[], Schema.SchemaError> =>
  Effect.forEach(Rec.toEntries(frontmatters), articleOf, { concurrency: 1 }).pipe(
    Effect.map((found) => newestFirst(Arr.getSomes(found))),
  );
