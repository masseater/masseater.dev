import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 nimado.app-name.app-name */
export const APP_NAME = "nimado";

export const { requireAppPrefix } = appNamed(APP_NAME);
