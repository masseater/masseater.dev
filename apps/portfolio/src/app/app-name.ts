import { ACCOUNT_STACK_NAME } from "@masseater.dev/owner-stack";
import { appNamed } from "@r_masseater/masseater-utils/app-name";

export const APP_NAME = ACCOUNT_STACK_NAME;

export const { prefix: PREFIX, requireAppPrefix } = appNamed(APP_NAME);

export { TRACE_DESTINATION } from "@masseater.dev/cloudflare-account/trace-destination";
