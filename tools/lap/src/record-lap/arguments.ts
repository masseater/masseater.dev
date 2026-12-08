/** @internal */
export type Invocation = Readonly<{ name: string; command: readonly [string, ...string[]] }>;
