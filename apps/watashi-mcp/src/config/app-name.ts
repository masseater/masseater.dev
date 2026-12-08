import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 watashi-mcp.app-name.app-name */
export const APP_NAME = "masseater-dev-watashi-mcp";

export const { prefix: PREFIX, requireAppPrefix } = appNamed(APP_NAME);
