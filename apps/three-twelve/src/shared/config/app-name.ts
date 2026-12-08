import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 three-twelve.app-name.app-name */
export const APP_NAME = "masseater-dev-three-twelve";

export const { prefix: PREFIX, requireAppPrefix } = appNamed(APP_NAME);
