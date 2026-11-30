import { plugin as effectUi } from "@effect/ui/html/HtmlServerVite";
import tailwindcss from "@tailwindcss/vite";
import { Option } from "effect";
import { defineConfig } from "vite-plus";
import type { UserConfig } from "vite-plus";

export type BuildInput =
  | string
  | { readonly pattern: string; readonly base: "workspace" }
  | { readonly auto: true };

export interface SiteOptions {
  readonly basePath: string;
  readonly searchIndexOrigin: Option.Option<string>;
  readonly assetHeaderArgs: string;
  readonly locked: readonly BuildInput[];
}

export type EffectUiSiteOptions = SiteOptions & Readonly<{ entry: string }>;

const siteConfig = ({
  basePath,
  assetHeaderArgs,
  locked,
  afterBuild,
}: Omit<SiteOptions, "searchIndexOrigin"> & Readonly<{ afterBuild: string }>): Pick<
  UserConfig,
  "base" | "environments" | "preview" | "run" | "test"
> => ({
  base: `${basePath}/`,
  run: {
    tasks: {
      dev: { command: "alchemy dev", cache: false },
      build: {
        command: `vp build && write-asset-headers ${assetHeaderArgs}${afterBuild}`,
        cache: { input: [...locked] },
      },
      deploy: { command: "alchemy deploy", cache: false },
      "deploy:production": {
        command: "alchemy deploy --stage production --yes",
        cache: false,
      },
      destroy: { command: "alchemy destroy", cache: false },
    },
  },
  preview: { host: "127.0.0.1" },
  environments: { client: { build: { outDir: `dist/client${basePath}` } } },
  test: {
    projects: [
      { extends: false, test: { name: "app", include: ["src/**/*.test.{ts,tsx}"] } },
      { extends: false, test: { name: "alchemy", include: ["*.test.ts"] } },
    ],
  },
});

const sitemapStep = ({
  searchIndexOrigin,
  basePath,
}: Pick<SiteOptions, "searchIndexOrigin" | "basePath">): string =>
  Option.match(searchIndexOrigin, {
    onNone: () => "",
    onSome: (origin) => ` && write-sitemap --origin ${origin} --base-path=${basePath}`,
  });

export const effectUiSiteConfig = ({
  entry,
  searchIndexOrigin,
  ...options
}: EffectUiSiteOptions): UserConfig =>
  defineConfig({
    ...siteConfig({
      ...options,
      afterBuild: sitemapStep({ searchIndexOrigin, basePath: options.basePath }),
    }),
    plugins: [tailwindcss(), effectUi({ entry })],
  });
