import { Layer } from "effect";
import { Digest, SecureRandom } from "effect/crypto";

/**
 * @hime5 watashi-mcp.defined-tool.server.services
 * @internal
 */
export const services = Layer.mergeAll(Digest.layerWebCrypto, SecureRandom.layerWebCrypto);
