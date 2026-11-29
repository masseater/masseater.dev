import { plugin as effectUi } from "@effect/ui/html/HtmlServerVite";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import rsc from "@vitejs/plugin-rsc";
import { Option } from "effect";
import { defineConfig } from "vite-plus";
import type { UserConfig } from "vite-plus";

import { externalizeInlineScripts } from "#/shared/lib/externalize-inline-scripts.ts";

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

const SITEMAP_FILE = "sitemap.xml";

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

export const startSiteConfig = ({ searchIndexOrigin, ...options }: SiteOptions): UserConfig =>
  defineConfig({
    ...siteConfig({ ...options, afterBuild: "" }),
    plugins: [
      devtools(),
      tailwindcss(),
      tanstackStart({
        srcDirectory: "src/app",
        rsc: { enabled: true },
        prerender: { enabled: true, crawlLinks: true },
        pages: [{ path: "/" }],
        sitemap: Option.match(searchIndexOrigin, {
          onNone: () => ({ enabled: false }),
          onSome: (host) => ({ host, outputPath: SITEMAP_FILE }),
        }),
      }),
      rsc(),
      viteReact(),
    ],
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

const NOT_FOUND_PATH = "/404";

export const startPrerenderedSiteConfig = ({
  searchIndexOrigin,
  ...options
}: SiteOptions): UserConfig =>
  defineConfig({
    ...siteConfig({ ...options, afterBuild: "" }),
    plugins: [
      devtools(),
      tailwindcss(),
      tanstackStart({
        srcDirectory: "src/app",
        rsc: { enabled: true },
        prerender: { enabled: true, crawlLinks: true, failOnError: true },
        pages: [{ path: "/" }],
        sitemap: Option.match(searchIndexOrigin, {
          onNone: () => ({ enabled: false }),
          onSome: (host) => ({ host, outputPath: SITEMAP_FILE }),
        }),
        spa: {
          enabled: true,
          maskPath: NOT_FOUND_PATH,
          prerender: { outputPath: NOT_FOUND_PATH, crawlLinks: false },
        },
      }),
      rsc(),
      viteReact(),
      externalizeInlineScripts("allow"),
    ],
  });
