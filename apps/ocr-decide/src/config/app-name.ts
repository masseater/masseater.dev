import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 ocr-decide.app-name.app-name */
export const APP_NAME = "ocr-decide";

export const { requireAppPrefix } = appNamed(APP_NAME);
