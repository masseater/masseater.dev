import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 cloudflare-account.app-name.app-name */
export const APP_NAME = "masseater-dev";

export const { prefix: PREFIX, requireAppPrefix } = appNamed(APP_NAME);
