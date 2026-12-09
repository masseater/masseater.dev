import { Option, Schema } from "effect";

/** @hime5 monkey-test.tauri-config.build */
const Build = Schema.Struct({
  beforeDevCommand: Schema.optional(Schema.String),
  devUrl: Schema.optional(Schema.String),
});

/** @hime5 monkey-test.tauri-config.tauri-config */
const TauriConfig = Schema.Struct({ build: Schema.optional(Build) });

/** @hime5 monkey-test.tauri-config.tauri-config-json */
export const TauriConfigJson = Schema.fromJsonString(TauriConfig);

/** @hime5 monkey-test.tauri-config.dev-server */
export type DevServer = Readonly<{ command: string; url: string }>;

/** @hime5 monkey-test.tauri-config.desktop-app */
export type DesktopApp = Readonly<{ name: string; dir: string; command: string; url: string }>;

const devServerOfBuild = (build: typeof Build.Type): Option.Option<DevServer> =>
  Option.all({
    command: Option.fromNullishOr(build.beforeDevCommand),
    url: Option.fromNullishOr(build.devUrl),
  });

export const devServerOf = (config: typeof TauriConfig.Type): Option.Option<DevServer> =>
  Option.flatMap(Option.fromNullishOr(config.build), devServerOfBuild);
