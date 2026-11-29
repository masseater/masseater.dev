import { Effect } from "effect";
import type { Plugin } from "vite-plus";

import { siteCardElement } from "#/features/render-site-card/model/card.ts";
import type { SiteCard } from "#/features/render-site-card/model/card.ts";
import { ogImageFileIn } from "#/shared/config/index.ts";
import { loadFonts, sansFontFiles, serifFontFiles } from "#/shared/lib/fonts.ts";
import { renderPng } from "#/shared/lib/png.ts";

const CLIENT_ENVIRONMENT = "client";

const fontFiles = { sans: sansFontFiles, serif: serifFontFiles } as const;

export type CardJob = Readonly<{
  card: SiteCard;
  readFile: (path: string) => Promise<Uint8Array>;
}>;

export const renderSiteCard = ({ card, readFile }: CardJob): Effect.Effect<Uint8Array> =>
  loadFonts({ files: fontFiles[card.face], readFile }).pipe(
    Effect.flatMap((fonts) => renderPng({ fonts, element: siteCardElement(card) })),
  );

export type SiteOgImage = SiteCard & Readonly<{ directory?: string }>;

export const siteOgImage = ({ directory = "", ...card }: SiteOgImage): Plugin => ({
  name: "site-og-image",
  apply: "build",
  generateBundle(): Promise<void> {
    if (this.environment.name !== CLIENT_ENVIRONMENT) {
      return Promise.resolve();
    }
    const { fs } = this;
    const emitted = renderSiteCard({ card, readFile: (path) => fs.readFile(path) }).pipe(
      Effect.flatMap((png) =>
        Effect.sync(() => {
          this.emitFile({ type: "asset", fileName: ogImageFileIn(directory), source: png });
        }),
      ),
    );
    return Effect.runPromise(emitted);
  },
});
