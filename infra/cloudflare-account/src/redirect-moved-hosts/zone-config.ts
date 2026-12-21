import { portfolio } from "#/describe-portfolio/index.ts";

import { movedHostRules, movedHosts, wwwRedirectRule } from "./moved-hosts.ts";

/** @hime5 cloudflare-account.zone-config.domain */
export const DOMAIN = new URL(portfolio.url).hostname;

/** @hime5 cloudflare-account.zone-config.moved-hosts */
export const MOVED_HOSTS = movedHosts(DOMAIN);

/** @hime5 cloudflare-account.zone-config.state-observability */
export const STATE_OBSERVABILITY = {
  enabled: true,
  logs: { enabled: true, invocationLogs: false },
};

/** @hime5 cloudflare-account.zone-config.moved-host-rules */
export const MOVED_HOST_RULES = [...movedHostRules(MOVED_HOSTS), wwwRedirectRule(DOMAIN)];
