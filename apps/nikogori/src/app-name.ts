import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 nikogori.app-name.app-name */
export const APP_NAME = "masseater-dev-nikogori";

export const { requireAppPrefix } = appNamed(APP_NAME);
