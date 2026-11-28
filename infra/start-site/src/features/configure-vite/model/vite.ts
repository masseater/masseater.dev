import { plugin as effectUi } from "@effect/ui/html/HtmlServerVite";
import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import rsc from "@vitejs/plugin-rsc";
import { Option, String as Str } from "effect";
import { defineConfig } from "vite-plus";
import type { UserConfig } from "vite-plus";

import { externalizeInlineScripts } from "#/features/externalize-inline-scripts/index.ts";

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

export type EffectUiSiteOptions = Omit<SiteOptions, "searchIndexOrigin"> &
  Readonly<{ entry: string }>;

const SITEMAP_FILE = "sitemap.xml";

const siteConfig = ({
  basePath,
  assetHeaderArgs,
  locked,
}: Omit<SiteOptions, "searchIndexOrigin">): Pick<
  UserConfig,
  "base" | "environments" | "preview" | "run" | "test"
> => ({
  base: `${basePath}/`,
  run: {
    tasks: {
      dev: { command: "alchemy dev", cache: false },
      build: {
        command: `vp build && write-asset-headers ${assetHeaderArgs}`,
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
    ...siteConfig(options),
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

export const effectUiSiteConfig = ({ entry, ...options }: EffectUiSiteOptions): UserConfig =>
  defineConfig({
    ...siteConfig(options),
    plugins: [tailwindcss(), effectUi({ entry })],
  });

export type HostSiteOptions = Omit<SiteOptions, "basePath">;

const ROOT_ASSETS_FLAG = "--root-assets";

const NOT_FOUND_PATH = "/404";

export const startHostSiteConfig = ({
  searchIndexOrigin,
  assetHeaderArgs,
  locked,
}: HostSiteOptions): UserConfig =>
  defineConfig({
    ...siteConfig({
      basePath: "",
      assetHeaderArgs: Str.trim(`${assetHeaderArgs} ${ROOT_ASSETS_FLAG}`),
      locked,
    }),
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
