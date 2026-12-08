import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 telemetry-sink.app-name.app-name */
export const APP_NAME = "masseater-dev-telemetry";

/** @hime5 telemetry-sink.app-name.telemetry-host */
export const TELEMETRY_HOST = "telemetry.masseater.dev";

export const { prefix: PREFIX, requireAppPrefix } = appNamed(APP_NAME);
