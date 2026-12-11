import { CONVERSATION_SOURCES, SITE_ORIGIN } from "@masseater.dev/watashi-protocol";
import type { ConversationSource } from "@masseater.dev/watashi-protocol";
import { Config, String as Str } from "effect";
import type { Option, Redacted } from "effect";

/**
 * @hime5 watashi.settings.service-token
 * @internal
 */
export type ServiceToken = Readonly<{ id: string; secret: Redacted.Redacted }>;

/**
 * @hime5 watashi.settings.agent-store-type
 * @internal
 */
export type AgentStore = Readonly<{ accountId: string; apiToken: Redacted.Redacted }>;

/**
 * @hime5 watashi.settings.settings-type
 * @internal
 */
export type Settings = Readonly<{
  url: string;
  home: string;
  service: Option.Option<ServiceToken>;
  agentStore: Option.Option<AgentStore>;
  send: boolean;
  source: ConversationSource;
  remoteSession: string;
}>;

const [LOCAL, CLOUD] = CONVERSATION_SOURCES;

const sourceOf = (remote: string): ConversationSource => {
  if (remote === "true") {
    return CLOUD;
  }
  return LOCAL;
};

/** @hime5 watashi.settings.user-home */
const userHome = Config.String("HOME").pipe(Config.orElse(() => Config.String("USERPROFILE")));

/** @hime5 watashi.settings.config-directory */
const configDirectory = Config.String("XDG_CONFIG_HOME").pipe(
  Config.orElse(() => userHome.pipe(Config.map((directory) => `${directory}/.config`))),
);

/** @hime5 watashi.settings.home */
const home = Config.String("WATASHI_HOME").pipe(
  Config.orElse(() => configDirectory.pipe(Config.map((directory) => `${directory}/watashi`))),
);

const withoutTrailingSlashes = (value: string): string => {
  let result = value;
  while (Str.endsWith("/")(result)) {
    result = Str.takeLeft(result.length - "/".length)(result);
  }
  return result;
};

/** @hime5 watashi.settings.url */
const url = Config.String("WATASHI_URL").pipe(
  Config.withDefault(SITE_ORIGIN),
  Config.map(withoutTrailingSlashes),
);

/** @hime5 watashi.settings.service */
const service = Config.all({
  id: Config.String("MCP_ACCESS_CLIENT_ID"),
  secret: Config.Redacted("MCP_ACCESS_CLIENT_SECRET"),
}).pipe(Config.option);

/** @hime5 watashi.settings.agent-store */
const agentStore = Config.all({
  accountId: Config.String("CLOUDFLARE_ACCOUNT_ID"),
  apiToken: Config.Redacted("CLOUDFLARE_API_TOKEN"),
}).pipe(Config.option);

/**
 * @hime5 watashi.settings.settings
 * @internal
 */
export const settings: Config.Config<Settings> = Config.all({
  url,
  home,
  service,
  agentStore,
  send: Config.Boolean("WATASHI_SEND_CONVERSATIONS").pipe(Config.withDefault(false)),
  source: Config.String("CLAUDE_CODE_REMOTE").pipe(Config.withDefault(""), Config.map(sourceOf)),
  remoteSession: Config.String("CLAUDE_CODE_REMOTE_SESSION_ID").pipe(Config.withDefault("")),
});
