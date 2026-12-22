import type { Ruleset } from "@alchemy.run/cloudflare";
import { portfolio } from "@r_masseater/cloudflare-site/portfolio";
import { Array as Arr, Record as Rec, String as Str, pipe } from "effect";

/** @hime5 cloudflare-account.moved-hosts.moved-status */
const MOVED_STATUS = 301;

/** @hime5 cloudflare-account.moved-hosts.trailing-slash */
const TRAILING_SLASH = "/";

/** @hime5 cloudflare-account.moved-hosts.start */
const START = 0;

const withoutTrailingSlash = (url: string): string => {
  if (Str.endsWith(TRAILING_SLASH)(url)) {
    return Str.slice(START, url.length - TRAILING_SLASH.length)(url);
  }
  return url;
};

/** @hime5 cloudflare-account.moved-hosts.moved-host */
export type MovedHost = Readonly<{ id: string; host: string; target: string }>;

/** @hime5 cloudflare-account.moved-hosts.path-only-targets */
const pathOnlyTargets: Readonly<Record<string, string>> = {
  holons: `${portfolio().url}/holons`,
  sashi: `${portfolio().url}/sashi`,
};

/** @hime5 cloudflare-account.moved-hosts.targets */
const targets: Readonly<Record<string, string>> = {
  ...pipe(portfolio().externalSections, Rec.map(withoutTrailingSlash)),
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

/** @hime5 cloudflare-account.moved-hosts.www-prefix */
const WWW_PREFIX = "www.";

export const wwwRedirectRule = (zone: string): Ruleset.Rule =>
  movedHostRule({
    id: "WwwRedirect",
    host: `${WWW_PREFIX}${zone}`,
    target: withoutTrailingSlash(portfolio().url),
  });

export const movedHostRules = (hosts: readonly MovedHost[]): Ruleset.Rule[] =>
  pipe(
    hosts,
    Arr.map((host) => movedHostRule(host)),
  );
