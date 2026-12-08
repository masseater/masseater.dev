import pkg from "#package.json" with { type: "json" };

/** @hime5 kogane.version.version */
export const VERSION: string = pkg.version;
