import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 rpp-kit-demo.app-name.app-name */
export const APP_NAME = "rpp-kit";

export const { requireAppPrefix } = appNamed(APP_NAME);
