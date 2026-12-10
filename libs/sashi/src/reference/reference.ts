import { Array as Arr, DateTime, Effect, Option, Order, Record as Rec, Schema, pipe } from "effect";

/** @hime5 sashi.reference.max-title */
const MAX_TITLE = 80;

/** @hime5 sashi.reference.max-note */
const MAX_NOTE = 200;

/** @hime5 sashi.reference.slug */
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u;

/** @hime5 sashi.reference.web-schemes */
const WEB_SCHEMES = new Set(["http:", "https:"]);

const isWebUrl = (value: string): boolean =>
  URL.canParse(value) && WEB_SCHEMES.has(new URL(value).protocol);

const isHttpsUrl = (value: string): boolean =>
  URL.canParse(value) && new URL(value).protocol === "https:";

const isIsoDate = (value: string): boolean =>
  Option.exists(DateTime.make(value), (dateTime) => DateTime.formatIsoDateUtc(dateTime) === value);

/** @hime5 sashi.reference.kinds */
export const KINDS = ["site", "ui", "video", "music", "image", "concept"] as const;

export const KindSchema = Schema.Literals(KINDS);

export type Kind = typeof KindSchema.Type;

/** @hime5 sashi.reference.kind-labels */
export const kindLabels = {
  site: "サイト",
  ui: "UI",
  video: "映像",
  music: "音楽",
  image: "絵・写真",
  concept: "概念・用語",
} as const satisfies Readonly<Record<Kind, string>>;

/** @hime5 sashi.reference.slug-schema */
const Slug = Schema.String.check(Schema.isPattern(SLUG)).annotate({
  description:
    "The reference's English name in kebab-case. An existing slug is rewritten, so reuse it to edit",
});

/** @hime5 sashi.reference.title-schema */
const Title = Schema.NonEmptyString.check(Schema.isMaxLength(MAX_TITLE)).annotate({
  description: "The work, page or term as it is called",
});

/** @hime5 sashi.reference.url-schema */
const Url = Schema.String.check(
  Schema.makeFilter(isWebUrl, { identifier: "WebUrl", description: "an http:// or https:// URL" }),
).annotate({
  description: "Link to the work. Leave out for a concept",
});

/** @hime5 sashi.reference.image-schema */
const Image = Schema.String.check(
  Schema.makeFilter(isHttpsUrl, { identifier: "HttpsUrl", description: "an https:// URL" }),
).annotate({
  description:
    "Address of the work's preview image, such as its og:image. Shown as the thumbnail by linking to the original, never copied",
});

/** @hime5 sashi.reference.at-schema */
const At = Schema.NonEmptyString.annotate({
  description: "The part that matters in a video or song, such as 1:02-1:14",
});

/** @hime5 sashi.reference.note-schema */
const Note = Schema.NonEmptyString.check(Schema.isMaxLength(MAX_NOTE)).annotate({
  description: "Why the owner points at it, in the owner's own words",
});

/** @hime5 sashi.reference.fields-schema */
export const ReferenceFields = Schema.Struct({
  title: Title,
  kind: KindSchema,
  url: Schema.optionalKey(Url),
  image: Schema.optionalKey(Image),
  at: Schema.optionalKey(At),
  note: Note,
});

/** @hime5 sashi.reference.input-schema */
export const ReferenceInput = Schema.Struct({ slug: Slug, ...ReferenceFields.fields });

/** @hime5 sashi.reference.schema */
export const ReferenceSchema = Schema.Struct({
  ...ReferenceInput.fields,
  date: Schema.String.check(
    Schema.makeFilter(isIsoDate, { identifier: "IsoDate", description: "a YYYY-MM-DD date" }),
  ),
});

export type Reference = typeof ReferenceSchema.Type;

const decodeReference = (content: unknown): Effect.Effect<Reference, Schema.SchemaError> =>
  Schema.decodeUnknownEffect(ReferenceSchema)(content);

const encodeString = Schema.encodeEffect(Schema.fromJsonString(Schema.String));

const newestFirst = Order.combine(
  Order.mapInput(Order.flip(Order.String), ({ date }: Reference) => date),
  Order.mapInput(Order.String, ({ slug }: Reference) => slug),
);

export const referencesOf = (
  files: Readonly<Record<string, unknown>>,
): Effect.Effect<readonly Reference[], Schema.SchemaError> =>
  Effect.forEach(Rec.values(files), decodeReference, { concurrency: 1 }).pipe(
    Effect.map((found) => Arr.sort(found, newestFirst)),
  );

export const referencePath = (slug: string): string => `apps/sashi/content/${slug}.json`;

const fieldsOf = ({
  date,
  input,
}: Readonly<{ date: string; input: typeof ReferenceInput.Type }>): readonly (readonly [
  string,
  string,
])[] =>
  pipe(
    [
      ["slug", input.slug],
      ["title", input.title],
      ["kind", input.kind],
      ["url", input.url],
      ["image", input.image],
      ["at", input.at],
      ["note", input.note],
      ["date", date],
    ] as const,
    Arr.flatMap(([key, value]) =>
      Option.fromNullishOr(value).pipe(
        Option.map((found) => [key, found] as const),
        Option.toArray,
      ),
    ),
  );

const lineOf = ([key, value]: readonly [string, string]): Effect.Effect<string> =>
  Effect.zipWith(encodeString(key), encodeString(value), (name, text) => `  ${name}: ${text}`).pipe(
    Effect.orDie,
  );

export const referenceContent = Effect.fn("referenceContent")(function* referenceContent(
  fields: Readonly<{ date: string; input: typeof ReferenceInput.Type }>,
) {
  const lines = yield* Effect.forEach(fieldsOf(fields), lineOf, { concurrency: 1 });
  return `{\n${Arr.join(lines, ",\n")}\n}\n`;
});
