import type { Ruleset } from "@alchemy.run/cloudflare";
import { portfolio } from "@r_masseater/masseater-utils/ui/portfolio";
import { Array as Arr, Record as Rec, String as Str, pipe } from "effect";

const MOVED_STATUS = 301;

const TRAILING_SLASH = /\/$/u;

export type MovedHost = Readonly<{ id: string; host: string; target: string }>;

const pathOnlyTargets: Readonly<Record<string, string>> = {
  holons: `${portfolio.url}/holons`,
  sashi: `${portfolio.url}/sashi`,
};

const targets: Readonly<Record<string, string>> = {
  ...pipe(
    portfolio.externalSections,
    Rec.map((url) => Str.replace(TRAILING_SLASH, "")(url)),
  ),
  ...pathOnlyTargets,
};

export const movedHosts = (zone: string): readonly MovedHost[] =>
  pipe(
    Rec.toEntries(targets),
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
