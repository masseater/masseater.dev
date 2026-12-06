import { contentSecurityPolicy as policyOf } from "@r_masseater/masseater-utils/security-headers";
import { BACKDROP_STYLE_HASH } from "@r_masseater/masseater-utils/ui/backdrop-palette";

export const IMAGE_HEADERS = { "Cross-Origin-Resource-Policy": "cross-origin" } as const;

export const contentSecurityPolicy = (nonce: string): string =>
  policyOf({
    script: [`'nonce-${nonce}'`, "'strict-dynamic'"],
    style: [`'nonce-${nonce}'`, BACKDROP_STYLE_HASH, "https://fonts.googleapis.com"],
    styleAttr: true,
    font: ["https://fonts.gstatic.com"],
    image: [
      "blob:",
      "https://i.ytimg.com",
      "https://upload.wikimedia.org",
      "https://thumb.wikimedia.org",
    ],
    worker: ["blob:"],
  });

export { SECURITY_HEADERS_CREDENTIALLESS as SECURITY_HEADERS } from "@r_masseater/masseater-utils/security-headers";
