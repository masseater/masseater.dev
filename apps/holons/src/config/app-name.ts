import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 holons.app-name.app-name */
export const APP_NAME = "masseater-dev-holons";

export const { requireAppPrefix } = appNamed(APP_NAME);
