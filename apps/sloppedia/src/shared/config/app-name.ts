import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 sloppedia.app-name.app-name */
export const APP_NAME = "masseater-dev-sloppedia";

export const { requireAppPrefix } = appNamed(APP_NAME);
