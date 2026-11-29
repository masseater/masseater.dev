import type { Ruleset } from "@alchemy.run/cloudflare";
import { portfolio } from "@masseater.dev/ui/portfolio";
import { Array as Arr, Record as Rec, String as Str, pipe } from "effect";

const MOVED_STATUS = 301;

const TRAILING_SLASH = /\/$/u;

export type MovedHost = Readonly<{ id: string; host: string; target: string }>;

const PATH_ONLY_SITES = ["holons", "sashi"] as const;

const sectionTargets: readonly (readonly [string, string])[] = pipe(
  Rec.toEntries(portfolio.externalSections),
  Arr.map(([section, url]) => [section, Str.replace(TRAILING_SLASH, "")(url)] as const),
);

const pathOnlyTargets: readonly (readonly [string, string])[] = pipe(
  PATH_ONLY_SITES,
  Arr.map((site) => [site, `${portfolio.url}/${site}`] as const),
);

export const movedHosts = (zone: string): readonly MovedHost[] =>
  pipe(
    [...sectionTargets, ...pathOnlyTargets],
    Arr.map(([site, target]) => ({
      id: `MovedHost-${site}`,
      host: `${site}.${zone}`,
      target,
    })),
  );

const movedHostRule = ({ host, target }: MovedHost): Ruleset.Rule => ({
  description: `Redirect ${host} to ${target}`,
  expression: `http.host eq "${host}"`,
  action: "redirect",
  actionParameters: {
    fromValue: {
      statusCode: MOVED_STATUS,
      preserveQueryString: true,
      targetUrl: { expression: `concat("${target}", http.request.uri.path)` },
    },
  },
});

export const movedHostRules = (hosts: readonly MovedHost[]): Ruleset.Rule[] =>
  pipe(
    hosts,
    Arr.map((host) => movedHostRule(host)),
  );
