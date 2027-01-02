import { chatAnswer } from "#/api/index.server.ts";
import type { ChatModel } from "#/api/index.server.ts";
import { ProfileAuthor } from "#/owner-profile/index.ts";
import type { ProfileRequest } from "#/owner-profile/index.ts";

/** @hime5 watashi-mcp.profile-ai.server.profile-model */
export const PROFILE_MODEL = "@cf/thinkingmachines/inkling-2-small";

/** @hime5 watashi-mcp.profile-ai.server.max-tokens */
const MAX_TOKENS = 40_000;

/** @hime5 watashi-mcp.profile-ai.server.agent */
const AGENT = "profile-writer";

/** @hime5 watashi-mcp.build-traits.profile-ai.chat-message */
type ChatMessage = Readonly<{ role: string; content: string }>;

/** @hime5 watashi-mcp.build-traits.profile-ai.answer-schema */
type AnswerSchema = Readonly<{ name: string; strict: boolean; schema: ProfileRequest["format"] }>;

/** @hime5 watashi-mcp.build-traits.profile-ai.chat-inputs */
type ChatInputs = Readonly<{
  messages: readonly ChatMessage[];
  response_format: Readonly<{ type: string; json_schema: AnswerSchema }>;
  max_tokens: number;
  reasoning_effort: string;
}>;

const inputsOf = (request: ProfileRequest): ChatInputs => ({
  messages: [
    { role: "system", content: request.instructions },
    { role: "user", content: request.input },
  ],
  response_format: {
    type: "json_schema",
    json_schema: { name: request.step, strict: true, schema: request.format },
  },
  max_tokens: MAX_TOKENS,
  reasoning_effort: "low",
});

export const profileAuthorOf = (ai: ChatModel): ProfileAuthor["Service"] =>
  ProfileAuthor.of({
    write: (request) =>
      chatAnswer({
        ai,
        model: PROFILE_MODEL,
        agent: AGENT,
        prompt: `${AGENT}.${request.step}`,
        inputs: inputsOf(request),
      }),
  });
