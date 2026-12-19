import { movedHostRules, movedHosts } from "./moved-hosts.ts";
import { site } from "./site.ts";

/** @hime5 portfolio.zone.domain */
export const DOMAIN = new URL(site.url).hostname;

/** @hime5 portfolio.zone.moved-hosts */
export const MOVED_HOSTS = movedHosts(DOMAIN);

/** @hime5 portfolio.zone.state-observability */
export const STATE_OBSERVABILITY = {
  enabled: true,
  logs: { enabled: true, invocationLogs: false },
};

/** @hime5 portfolio.zone.moved-host-rules */
export const MOVED_HOST_RULES = movedHostRules(MOVED_HOSTS);
