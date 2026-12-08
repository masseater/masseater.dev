import { appNamed } from "@r_masseater/workers-otel/app-name";

export const APP_NAME = "med-db";

export const { requireAppPrefix } = appNamed(APP_NAME);
