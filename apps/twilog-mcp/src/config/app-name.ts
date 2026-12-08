import { appNamed } from "@r_masseater/workers-otel/app-name";

/** @hime5 twilog-mcp.app-name.app-name */
export const APP_NAME = "masseater-dev-twilog";

export const { prefix: PREFIX, requireAppPrefix } = appNamed(APP_NAME);
