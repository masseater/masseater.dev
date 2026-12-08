import pkg from "#package.json" with { type: "json" };

/** @hime5 watashi.version.version */
export const VERSION: string = pkg.version;
