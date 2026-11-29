import { movedHostRules, movedHosts } from "./moved-hosts.ts";
import { site } from "./site.ts";

export const DOMAIN = new URL(site.url).hostname;

export const MOVED_HOST_RULES = movedHostRules(movedHosts(DOMAIN));
