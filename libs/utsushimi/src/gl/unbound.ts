import { Option } from "effect";

/** @hime5 utsushimi.unbound.unbound-target */
export const UNBOUND_TARGET = Option.getOrNull(Option.none<WebGLFramebuffer>());

/** @hime5 utsushimi.unbound.unbound-texture */
export const UNBOUND_TEXTURE = Option.getOrNull(Option.none<WebGLTexture>());

/** @hime5 utsushimi.unbound.no-pixels */
export const NO_PIXELS = Option.getOrNull(Option.none<ArrayBufferView>());
