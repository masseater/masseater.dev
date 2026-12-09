/**
 * @hime5 lap.arguments.invocation
 * @internal
 */
export type Invocation = Readonly<{ name: string; command: readonly [string, ...string[]] }>;
