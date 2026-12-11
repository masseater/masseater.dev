import {
  Array as Arr,
  Duration,
  Effect,
  Option,
  Record as Rec,
  Schedule,
  Schema,
  String as Str,
  pipe,
} from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import { parseFragment } from "parse5";
import type { DefaultTreeAdapterTypes } from "parse5";

/** @hime5 portfolio.wikimedia.free-prefixes */
const FREE_PREFIXES: readonly string[] = [
  "cc0",
  "cc by",
  "cc-by",
  "public domain",
  "pd",
  "gfdl",
  "attribution",
  "no restrictions",
  "fal",
];

/** @hime5 portfolio.wikimedia.user-agent */
const USER_AGENT = "masseater.dev seikin-techniques (https://masseater.dev)";

/** @hime5 portfolio.wikimedia.batch */
const BATCH = 40;

/** @hime5 portfolio.wikimedia.retries */
const RETRIES = 5;

/** @hime5 portfolio.wikimedia.backoff-seconds */
const BACKOFF_SECONDS = 2;

/** @hime5 portfolio.wikimedia.pause-seconds */
const PAUSE_SECONDS = 1;

/** @hime5 portfolio.wikimedia.backoff */
const BACKOFF = Duration.seconds(BACKOFF_SECONDS);

/** @hime5 portfolio.wikimedia.pause */
const PAUSE = Duration.seconds(PAUSE_SECONDS);

/** @hime5 portfolio.wikimedia.thumb-width */
const THUMB_WIDTH = "800";

/** @hime5 portfolio.wikimedia.artist-limit */
const ARTIST_LIMIT = 120;

/** @hime5 portfolio.wikimedia.start */
const START = 0;

/** @hime5 portfolio.wikimedia.file-prefix */
const FILE_PREFIX = "File:";

/** @hime5 portfolio.wikimedia.indent */
const INDENT = { space: 2 } as const;

/** @hime5 portfolio.fetch-technique-examples.wikimedia.step */
const Step = Schema.Struct({ from: Schema.String, to: Schema.String });
/** @hime5 portfolio.fetch-technique-examples.wikimedia.steps */
const Steps = Step.pipe(Schema.Array, Schema.optionalKey);

/** @hime5 portfolio.fetch-technique-examples.wikimedia.page */
const Page = Schema.Struct({ title: Schema.String, pageimage: Schema.optionalKey(Schema.String) });
/** @hime5 portfolio.fetch-technique-examples.wikimedia.page-query */
const PageQuery = Schema.Struct({
  normalized: Steps,
  redirects: Steps,
  pages: Page.pipe(Schema.Array, Schema.optionalKey),
});
/** @hime5 portfolio.fetch-technique-examples.wikimedia.page-images */
const PageImages = Schema.Struct({ query: Schema.optionalKey(PageQuery) });

/** @hime5 portfolio.fetch-technique-examples.wikimedia.meta */
const Meta = Schema.optionalKey(Schema.Struct({ value: Schema.Unknown }));
/** @hime5 portfolio.fetch-technique-examples.wikimedia.ext-metadata */
const ExtMetadata = Schema.Struct({ LicenseShortName: Meta, Artist: Meta });
/** @hime5 portfolio.fetch-technique-examples.wikimedia.image-info */
const ImageInfo = Schema.Struct({
  url: Schema.String,
  descriptionurl: Schema.String,
  thumburl: Schema.optionalKey(Schema.String),
  width: Schema.optionalKey(Schema.Finite),
  height: Schema.optionalKey(Schema.Finite),
  thumbwidth: Schema.optionalKey(Schema.Finite),
  thumbheight: Schema.optionalKey(Schema.Finite),
  extmetadata: Schema.optionalKey(ExtMetadata),
});
/** @hime5 portfolio.fetch-technique-examples.wikimedia.file-page */
const FilePage = Schema.Struct({
  title: Schema.String,
  imageinfo: ImageInfo.pipe(Schema.Array, Schema.optionalKey),
});
/** @hime5 portfolio.fetch-technique-examples.wikimedia.file-query */
const FileQuery = Schema.Struct({
  normalized: Steps,
  pages: FilePage.pipe(Schema.Array, Schema.optionalKey),
});
/** @hime5 portfolio.fetch-technique-examples.wikimedia.commons */
const Commons = Schema.Struct({ query: Schema.optionalKey(FileQuery) });

/** @hime5 portfolio.fetch-technique-examples.wikimedia.example */
const Example = Schema.Struct({
  artist: Schema.String,
  file: Schema.String,
  height: Schema.optionalKey(Schema.Finite),
  license: Schema.String,
  src: Schema.String,
  title: Schema.String,
  width: Schema.optionalKey(Schema.Finite),
});
/** @hime5 portfolio.fetch-technique-examples.wikimedia.examples */
export const Examples = Schema.Record(Schema.String, Example);
/** @hime5 portfolio.fetch-technique-examples.wikimedia.examples-file */
export const ExamplesFile = Schema.fromJsonString(Examples, INDENT);

type StepValue = typeof Step.Type;
/** @internal */
export type ImageInfoValue = typeof ImageInfo.Type;
export type ExampleValue = typeof Example.Type;
export type Licensed = Omit<ExampleValue, "title">;

const listOf = <Item>(items: readonly Item[] | undefined): readonly Item[] => items ?? [];

export const underscored = Str.replaceAll(" ", "_");

const query = Effect.fn("wikimedia.query")(function* query<Codec extends Schema.Constraint>(
  codec: Codec,
  host: string,
  params: Readonly<Record<string, string>>,
) {
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.filterStatusOk,
    HttpClient.retry({ schedule: Schedule.exponential(BACKOFF), times: RETRIES }),
  );
  const response = yield* client.get(`https://${host}/w/api.php`, {
    urlParams: { action: "query", format: "json", formatversion: "2", ...params },
    headers: { "User-Agent": USER_AGENT },
    acceptJson: true,
  });
  yield* Effect.sleep(PAUSE);
  return yield* HttpClientResponse.schemaBodyJson(codec)(response);
});

const collectFragmentText = (node: DefaultTreeAdapterTypes.Node): string => {
  if (node.nodeName === "#text" && "value" in node) {
    return node.value;
  }
  if (!("childNodes" in node)) {
    return "";
  }
  return Arr.reduce(node.childNodes, "", (acc, child) => `${acc}${collectFragmentText(child)}`);
};

const stripHtml = (html: string): string => collectFragmentText(parseFragment(html));

const isFreeLicense = (license: string): boolean => {
  const lower = Str.toLowerCase(license);
  return pipe(
    FREE_PREFIXES,
    Arr.some((prefix) => Str.startsWith(prefix)(lower)),
  );
};

const textOf = (meta: { readonly value: unknown } | undefined): string =>
  pipe(
    Option.fromUndefinedOr(meta),
    Option.map(({ value }) => value),
    Option.filter(Str.isString),
    Option.map(stripHtml),
    Option.map(Str.trim),
    Option.getOrElse(() => ""),
  );

const originOf =
  (steps: readonly StepValue[]) =>
  (title: string): string => {
    const step = Arr.findFirst(steps, ({ to }) => to === title);
    if (Option.isNone(step)) {
      return title;
    }
    const rest = pipe(
      steps,
      Arr.filter((other) => other !== step.value),
    );
    return originOf(rest)(step.value.from);
  };

const imagesOfPage = ({
  query: found,
}: typeof PageImages.Type): readonly (readonly [string, string])[] => {
  const steps = Option.fromUndefinedOr(found);
  const origin = originOf(
    pipe(
      steps,
      Option.map(({ normalized, redirects }) => [...listOf(normalized), ...listOf(redirects)]),
      Option.getOrElse((): readonly StepValue[] => []),
    ),
  );
  const pages = pipe(
    steps,
    Option.map(({ pages: listed }) => listOf(listed)),
    Option.getOrElse(() => []),
  );
  return pipe(
    pages,
    Arr.flatMap(({ title, pageimage }) =>
      pipe(
        Option.fromUndefinedOr(pageimage),
        Option.map((file) => [origin(title), file] as const),
        Option.toArray,
      ),
    ),
  );
};

/** @internal */
export const pageImages = Effect.fn("pageImages")(function* pageImages(
  lang: string,
  titles: readonly string[],
) {
  const pages = yield* Effect.forEach(
    Arr.chunksOf(titles, BATCH),
    (batch) =>
      query(PageImages, `${lang}.wikipedia.org`, {
        prop: "pageimages",
        piprop: "name",
        redirects: "1",
        titles: Arr.join(batch, "|"),
      }),
    { concurrency: 1 },
  );
  return pipe(pages, Arr.flatMap(imagesOfPage), Rec.fromEntries);
});

const sourceOf = (info: ImageInfoValue): string =>
  pipe(
    Str.split(info.thumburl ?? info.url, "?"),
    Arr.head,
    Option.getOrElse(() => info.url),
  );

const licensedOf = (info: ImageInfoValue): Option.Option<Licensed> => {
  const meta = Option.fromUndefinedOr(info.extmetadata);
  const license = pipe(
    meta,
    Option.flatMapNullishOr((found) => found.LicenseShortName),
    Option.getOrUndefined,
    textOf,
  );
  const artist = pipe(
    meta,
    Option.flatMapNullishOr((found) => found.Artist),
    Option.getOrUndefined,
    textOf,
  );
  const size = Rec.getSomes({
    width: Option.fromUndefinedOr(info.thumbwidth ?? info.width),
    height: Option.fromUndefinedOr(info.thumbheight ?? info.height),
  });
  return Option.liftPredicate(
    {
      src: sourceOf(info),
      ...size,
      file: info.descriptionurl,
      artist: Str.slice(START, ARTIST_LIMIT)(artist),
      license,
    },
    () => isFreeLicense(license),
  );
};

const infosOfPage =
  <Value>(read: (info: ImageInfoValue) => Option.Option<Value>) =>
  ({ query: found }: typeof Commons.Type): readonly (readonly [string, Value])[] => {
    const result = Option.fromUndefinedOr(found);
    const origin = originOf(
      pipe(
        result,
        Option.map(({ normalized }) => listOf(normalized)),
        Option.getOrElse(() => []),
      ),
    );
    const pages = pipe(
      result,
      Option.map(({ pages: listed }) => listOf(listed)),
      Option.getOrElse(() => []),
    );
    return pipe(
      pages,
      Arr.flatMap(({ title, imageinfo }) =>
        pipe(
          Arr.head(listOf(imageinfo)),
          Option.flatMap(read),
          Option.map((value) => {
            const name = Str.slice(FILE_PREFIX.length)(origin(title));
            return [underscored(name), value] as const;
          }),
          Option.toArray,
        ),
      ),
    );
  };

/** @internal */
export const commonsInfos = Effect.fn("commonsInfos")(function* commonsInfos<Value>(
  files: readonly string[],
  params: Readonly<Record<string, string>>,
  read: (info: ImageInfoValue) => Option.Option<Value>,
) {
  const pages = yield* Effect.forEach(
    Arr.chunksOf(files, BATCH),
    (batch) => {
      const titles = pipe(
        batch,
        Arr.map((name) => `${FILE_PREFIX}${name}`),
        Arr.join("|"),
      );
      return query(Commons, "commons.wikimedia.org", { prop: "imageinfo", ...params, titles });
    },
    { concurrency: 1 },
  );
  return pipe(pages, Arr.flatMap(infosOfPage(read)), Rec.fromEntries);
});

/** @internal */
export const commons = (files: readonly string[]): ReturnType<typeof commonsInfos<Licensed>> =>
  commonsInfos(files, { iiprop: "url|extmetadata", iiurlwidth: THUMB_WIDTH }, licensedOf);
