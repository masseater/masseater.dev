/** @hime5 exposure-protocol.sign-in-path.sign-in-paths */
const SIGN_IN_PATHS: readonly string[] = ["artifacts.masseater.dev/login"];

/** @hime5 exposure-protocol.sign-in-path.owner-paths */
const OWNER_PATHS: readonly string[] = ["artifacts.masseater.dev/mcp"];

export const signInPaths = (): typeof SIGN_IN_PATHS => SIGN_IN_PATHS;

export const ownerPaths = (): typeof OWNER_PATHS => OWNER_PATHS;
