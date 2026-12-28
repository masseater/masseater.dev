import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 artifacts.app-name.app-name */
export const APP_NAME = "masseater-dev-artifacts";

export const { prefix: PREFIX, requireAppPrefix } = appNamed(APP_NAME);
