import { Array as Arr, Effect, Option, Schema, pipe } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import { ManifestSchema, publishedBinOf } from "#/published-package/index.ts";
import type { PublishedBin } from "#/published-package/index.ts";

/** @hime5 monkey-test.list-published-bins.registry */
const REGISTRY = "https://registry.npmjs.org";

/** @hime5 monkey-test.list-published-bins.maintainer */
const MAINTAINER = "r_masseater";

/** @hime5 monkey-test.list-published-bins.search-size */
const SEARCH_SIZE = "250";

/** @hime5 monkey-test.list-published-bins.concurrency */
const CONCURRENCY = 8;

/** @hime5 monkey-test.list-published-bins.package-schema */
const PackageSchema = Schema.Struct({ name: Schema.String });

/** @hime5 monkey-test.list-published-bins.search-schema */
const SearchSchema = Schema.Struct({
  objects: Schema.Array(Schema.Struct({ package: PackageSchema })),
});

const searchedNames = Effect.fn("monkey.cli.search")(function* searchedNames() {
  const client = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);
  const request = pipe(
    HttpClientRequest.get(`${REGISTRY}/-/v1/search`),
    HttpClientRequest.setUrlParams({ text: `maintainer:${MAINTAINER}`, size: SEARCH_SIZE }),
  );
  const response = yield* client.execute(request);
  const found = yield* HttpClientResponse.schemaBodyJson(SearchSchema)(response);
  return pipe(
    found.objects,
    Arr.map(({ package: { name } }) => name),
  );
});

const latestOf = Effect.fn("monkey.cli.latest")(function* latestOf(name: string) {
  const client = (yield* HttpClient.HttpClient).pipe(HttpClient.filterStatusOk);
  const response = yield* client.execute(
    HttpClientRequest.get(`${REGISTRY}/${encodeURIComponent(name)}/latest`),
  );
  const manifest = yield* HttpClientResponse.schemaBodyJson(ManifestSchema)(response);
  return publishedBinOf(manifest);
});

const publishedBinsOf = Effect.fn("monkey.cli.publishedBins")(function* publishedBinsOf() {
  const names = yield* searchedNames();
  const manifests = yield* Effect.forEach(names, latestOf, { concurrency: CONCURRENCY });
  return pipe(manifests, Arr.flatMap(Option.toArray)) satisfies readonly PublishedBin[];
});

/** @internal */
export const listPublishedBins = publishedBinsOf;
