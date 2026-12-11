import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 labs.app-name.app-name */
export const APP_NAME = "masseater-dev-labs";

export const { requireAppPrefix } = appNamed(APP_NAME);
