import type { Ruleset } from "@alchemy.run/cloudflare";
import { portfolio } from "@masseater.dev/ui/portfolio";
import { Array as Arr, Record as Rec, String as Str, pipe } from "effect";

const MOVED_STATUS = 301;

const TRAILING_SLASH = /\/$/u;

export type MovedHost = Readonly<{ id: string; host: string; target: string }>;

export const movedHosts = (zone: string): readonly MovedHost[] =>
  pipe(
    Rec.toEntries(portfolio.externalSections),
    Arr.map(([section, url]) => ({
      id: `MovedHost-${section}`,
      host: `${section}.${zone}`,
      target: Str.replace(TRAILING_SLASH, "")(url),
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
