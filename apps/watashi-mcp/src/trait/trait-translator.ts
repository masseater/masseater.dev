import type { failedAt } from "@masseater.dev/mcp-tool-call";
import { Array as Arr, Context, Effect, String as Str } from "effect";

import { chatAnswer } from "#/api/index.server.ts";
import type { ChatModel } from "#/api/index.server.ts";

type UpstreamFailed = ReturnType<ReturnType<typeof failedAt>>;

/** @hime5 watashi-mcp.trait-translator.translate-model */
export const TRANSLATE_MODEL = "@cf/google/gemma-4-26b-a4b-it";

/** @hime5 watashi-mcp.trait-translator.max-tokens */
const MAX_TOKENS = 4096;

/** @hime5 watashi-mcp.trait-translator.agent */
const AGENT = "trait-translator";

/** @hime5 watashi-mcp.trait-translator.instructions */
const INSTRUCTIONS = Arr.join(
  [
    "Translate the user's English text into natural Japanese.",
    "Keep every line and every leading '- ' bullet exactly as they are, one translated line per source line.",
    "Keep proper nouns, product names and code as written.",
    "Answer with the translation only.",
  ],
  " ",
);

export class TraitTranslator extends Context.Service<
  TraitTranslator,
  { readonly toJapanese: (english: string) => Effect.Effect<string, UpstreamFailed> }
>()("watashi-mcp/trait/trait-translator/TraitTranslator") {}

/** @hime5 watashi-mcp.trait.trait-translator.chat-message */
type ChatMessage = Readonly<{ role: string; content: string }>;

/** @hime5 watashi-mcp.trait.trait-translator.chat-inputs */
type ChatInputs = Readonly<{
  messages: readonly ChatMessage[];
  max_tokens: number;
  chat_template_kwargs: Readonly<{ enable_thinking: boolean }>;
}>;

const inputsOf = (english: string): ChatInputs => ({
  messages: [
    { role: "system", content: INSTRUCTIONS },
    { role: "user", content: english },
  ],
  max_tokens: MAX_TOKENS,
  chat_template_kwargs: { enable_thinking: false },
});

export const translatorOf = (ai: ChatModel): TraitTranslator["Service"] =>
  TraitTranslator.of({
    toJapanese: (english) =>
      chatAnswer({
        ai,
        model: TRANSLATE_MODEL,
        agent: AGENT,
        prompt: AGENT,
        inputs: inputsOf(english),
      }).pipe(Effect.map(Str.trim)),
  });
