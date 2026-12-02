import { appNamed } from "@r_masseater/masseater-utils/app-name";

export const APP_NAME = "masseater-dev-telemetry";

export const TELEMETRY_HOST = "telemetry.masseater.dev";

export const { prefix: PREFIX, requireAppPrefix } = appNamed(APP_NAME);
