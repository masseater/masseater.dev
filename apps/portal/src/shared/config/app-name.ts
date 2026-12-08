import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 portal.app-name.app-name */
export const APP_NAME = "masseater-dev-portal";

export const { prefix: PREFIX, requireAppPrefix } = appNamed(APP_NAME);
