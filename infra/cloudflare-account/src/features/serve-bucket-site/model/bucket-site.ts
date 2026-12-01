import type { Ruleset } from "@alchemy.run/cloudflare";
import { Array as Arr, Boolean as Bool, Record as Rec, String as Str, pipe } from "effect";
import { SPECULATION_RULES_SOURCE, serverPageHeaders } from "security-headers";
import type { PageSources } from "security-headers";

export type BucketSite = Readonly<{
  host: string;
  workerPaths: readonly string[];
  sources: PageSources;
}>;

export type HeaderEdit = Readonly<{ operation: "set"; value: string }>;

export type BucketSiteRules = Readonly<{
  responseHeaders: Ruleset.Rule;
  requestTransform: Ruleset.Rule;
  cacheSettings: Ruleset.Rule;
}>;

const WILDCARD = "*";

const TRAILING_WILDCARD = /\*$/u;

const MISSING_PAGE_TTL_SECONDS = 60;

const CLIENT_ERRORS = { from: 400, to: 499 } as const;

export const headerEdits = (
  headers: Readonly<Record<string, string>>,
): Readonly<Record<string, HeaderEdit>> =>
  pipe(
    headers,
    Rec.map((value): HeaderEdit => ({ operation: "set", value })),
  );

const pathMatch = (pattern: string): string =>
  Bool.match(Str.endsWith(WILDCARD)(pattern), {
    onTrue: () =>
      `starts_with(http.request.uri.path, "${Str.replace(TRAILING_WILDCARD, "")(pattern)}")`,
    onFalse: () => `http.request.uri.path eq "${pattern}"`,
  });

const onHost = ({ host }: BucketSite): string => `http.host eq "${host}"`;

export const onBucket = (site: BucketSite): string =>
  `${onHost(site)} and not (${pipe(site.workerPaths, Arr.map(pathMatch), Arr.join(" or "))})`;

export const bucketPageHeaders = ({ sources }: BucketSite): Readonly<Record<string, string>> =>
  serverPageHeaders({
    ...sources,
    script: [...Arr.fromIterable(sources.script ?? []), SPECULATION_RULES_SOURCE],
  });

export const bucketSiteRules = (site: BucketSite): BucketSiteRules => ({
  responseHeaders: {
    description: `Add the page security headers to what the R2 bucket of ${site.host} serves`,
    expression: onBucket(site),
    action: "rewrite",
    actionParameters: { headers: headerEdits(bucketPageHeaders(site)) },
  },
  requestTransform: {
    description: `Serve the home page of ${site.host} from its R2 object`,
    expression: `${onHost(site)} and http.request.uri.path eq "/"`,
    action: "rewrite",
    actionParameters: { uri: { path: { value: "/index.html" } } },
  },
  cacheSettings: {
    description: `Cache what the R2 bucket of ${site.host} serves, ignoring query strings`,
    expression: onBucket(site),
    action: "set_cache_settings",
    actionParameters: {
      cache: true,
      edgeTtl: {
        mode: "respect_origin",
        statusCodeTtl: [{ statusCodeRange: CLIENT_ERRORS, value: MISSING_PAGE_TTL_SECONDS }],
      },
      cacheKey: { customKey: { queryString: { exclude: { all: true } } } },
    },
  },
});
