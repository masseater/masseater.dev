import type { Ruleset } from "@alchemy.run/cloudflare";
import { portfolio } from "@r_masseater/react-ui/portfolio";
import { Array as Arr, Record as Rec, String as Str, pipe } from "effect";

/** @hime5 portfolio.moved-hosts.moved-status */
const MOVED_STATUS = 301;

/** @hime5 portfolio.moved-hosts.trailing-slash */
const TRAILING_SLASH = /\/$/u;

/** @hime5 portfolio.config.moved-hosts.moved-host */
export type MovedHost = Readonly<{ id: string; host: string; target: string }>;

/** @hime5 portfolio.moved-hosts.path-only-targets */
const pathOnlyTargets: Readonly<Record<string, string>> = {
  holons: `${portfolio.url}/holons`,
  sashi: `${portfolio.url}/sashi`,
};

/** @hime5 portfolio.moved-hosts.targets */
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
