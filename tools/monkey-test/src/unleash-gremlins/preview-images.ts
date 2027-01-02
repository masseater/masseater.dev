import { Array as Arr, Effect, Option, Schema, String as Str, pipe } from "effect";
import type { Page } from "playwright";

import { inBrowser } from "#/browser.ts";
import { FindingKind, findingOf } from "#/finding/index.ts";
import type { Finding } from "#/finding/index.ts";

import { previewImagesScript } from "./page-scripts/index.ts";

/** @hime5 monkey-test.preview-images.ok */
const OK = 200;

/** @hime5 monkey-test.preview-images.images */
const Images = Schema.Array(Schema.String);

/** @hime5 monkey-test.preview-images.answer */
type Answer = Readonly<{ status: number; contentType: string }>;

export const problemOf = ({ status, contentType }: Answer): Option.Option<string> =>
  pipe(
    Option.some(`answered ${String(status)} ${contentType}`),
    Option.filter(() => status !== OK || !Str.startsWith("image/")(contentType)),
  );

const imagesOf = (page: Page): Effect.Effect<readonly string[]> =>
  inBrowser(() => page.evaluate(previewImagesScript)).pipe(
    Effect.flatMap(Schema.decodeUnknownEffect(Images)),
    Effect.tapError((failure) => Effect.logWarning("preview_images.unreadable", failure)),
    Effect.orElseSucceed((): readonly string[] => []),
  );

const checked = (
  { page, url }: Readonly<{ page: Page; url: string }>,
  image: string,
): Effect.Effect<Option.Option<Finding>> =>
  inBrowser(() => page.request.get(image)).pipe(
    Effect.match({
      onFailure: ({ message }) => Option.some(message),
      onSuccess: (response) =>
        problemOf({
          status: response.status(),
          contentType: response.headers()["content-type"] ?? "",
        }),
    }),
    Effect.map(
      Option.map((problem) =>
        findingOf({
          kind: FindingKind.enums.pagePreview,
          target: url,
          detail: `${image} ${problem}`,
        }),
      ),
    ),
  );

const broken = Effect.fn(function* broken(run: Readonly<{ page: Page; url: string }>) {
  const images = yield* imagesOf(run.page);
  const found = yield* Effect.forEach(images, (image) => checked(run, image), { concurrency: 1 });
  return Arr.getSomes(found);
});

/** @internal */
export const brokenPreviews = broken;
