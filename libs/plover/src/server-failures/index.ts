export {
  isTransportError,
  lostOr,
  rpcDefect,
  serverFailure,
  transportFailure,
} from "./failures.ts";
export type { ServerFailure } from "./failures.ts";
export { PloverServerDefect } from "./server-defect.ts";
export { PloverServerDenied } from "./server-denied.ts";
export { PloverServerRejected } from "./server-rejected.ts";
export { PloverTransportFailure } from "./transport-failure.ts";
export { PloverProbeDefect } from "./probe-defect.ts";
