import { Record as Rec } from "effect";
import { describe, expect, test } from "vite-plus/test";

import { SECURITY_HEADERS_EMBEDDING, contentSecurityPolicy } from "./headers.ts";

describe("contentSecurityPolicy", () => {
  test("font を渡すと、自分のオリジンに加えてその取得元から書体を読ませる", () => {
    expect(
      contentSecurityPolicy({ script: [], style: [], font: ["https://fonts.example"] }),
    ).toContain("; font-src 'self' https://fonts.example; ");
  });

  test("font を渡さないと font-src を書かず、default-src に任せる", () => {
    expect(contentSecurityPolicy({ script: [], style: [] })).not.toContain("font-src");
  });
});

describe("contentSecurityPolicy の frame", () => {
  test("frame を渡すと、その取得元だけを frame-src に許す", () => {
    expect(
      contentSecurityPolicy({ script: [], style: [], frame: ["https://player.example"] }),
    ).toContain("; frame-src https://player.example; ");
  });

  test("frame を渡さないと frame-src を書かず、default-src に任せる", () => {
    expect(contentSecurityPolicy({ script: [], style: [] })).not.toContain("frame-src");
  });
});

describe("SECURITY_HEADERS_EMBEDDING", () => {
  test("外部の動画プレイヤーを埋め込むページ用のヘッダーは COEP を付けない", () => {
    expect(Rec.keys(SECURITY_HEADERS_EMBEDDING)).not.toContain("Cross-Origin-Embedder-Policy");
    expect(SECURITY_HEADERS_EMBEDDING["Cross-Origin-Opener-Policy"]).toBe("same-origin");
  });
});
