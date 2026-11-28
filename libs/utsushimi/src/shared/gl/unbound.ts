import { Option } from "effect";

export const UNBOUND_TARGET = Option.getOrNull(Option.none<WebGLFramebuffer>());
export const UNBOUND_TEXTURE = Option.getOrNull(Option.none<WebGLTexture>());
export const NO_PIXELS = Option.getOrNull(Option.none<ArrayBufferView>());
