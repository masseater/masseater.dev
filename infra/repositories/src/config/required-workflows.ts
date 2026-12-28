/** @hime5 repositories.required-workflows.names */
export const REQUIRED_WORKFLOWS = ["pr-title", "up-to-date", "verify-renovate"] as const;

export const reusedContextOf = (workflow: string): string => `${workflow} / ${workflow}`;
