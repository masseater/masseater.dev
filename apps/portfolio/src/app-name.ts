import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 portfolio.app-name.app-name */
export const APP_NAME = "masseater-dev";

export const { prefix: PREFIX, requireAppPrefix } = appNamed(APP_NAME);

export { TRACE_DESTINATION } from "@masseater.dev/cloudflare-account/japan";
