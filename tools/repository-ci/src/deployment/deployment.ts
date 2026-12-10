import { Schema } from "effect";

/** @hime5 repository-ci.deployment.production */
const PRODUCTION = "production";

/** @hime5 repository-ci.deployment.stages */
const STAGES = "stages";

/**
 * @hime5 repository-ci.deployment.stacks
 * @internal
 */
export const Stacks = Schema.Struct({ name: Schema.String, filter: Schema.String }).pipe(
  Schema.Array,
  Schema.fromJsonString,
);

/**
 * @hime5 repository-ci.deployment.deployment-record
 * @internal
 */
export type DeploymentRecord = Readonly<{ environment: string; task: string }>;

/** @internal */
export const deployed = (stack: string): DeploymentRecord => ({
  environment: PRODUCTION,
  task: `deploy:${stack}`,
});

/** @internal */
export const staged =
  (task: string) =>
  (stack: string): DeploymentRecord => ({ environment: STAGES, task: `${task}:${stack}` });

/** @internal */
export const isProduction = (environment: string): boolean => environment === PRODUCTION;
