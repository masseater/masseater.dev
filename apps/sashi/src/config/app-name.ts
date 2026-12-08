import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 sashi.app-name.app-name */
export const APP_NAME = "masseater-dev-sashi";

export const { requireAppPrefix } = appNamed(APP_NAME);
