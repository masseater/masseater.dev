import { Context } from "effect";

/** @hime5 watashi-mcp.conversation.conversation-objects.stored-object */
export type StoredObject = Readonly<{ body: ReadableStream<Uint8Array<ArrayBuffer>> }>;

/** @hime5 watashi-mcp.conversation.conversation-objects.put-options */
export type PutOptions = Readonly<{ httpMetadata: Readonly<{ contentType: string }> }>;

/** @hime5 watashi-mcp.conversation.conversation-objects.object-store */
export type ObjectStore = Readonly<{
  get: (key: string) => Promise<StoredObject | null>;
  put: (key: string, body: Uint8Array, options: PutOptions) => Promise<unknown>;
  delete: (key: string) => Promise<void>;
}>;

export class ConversationObjects extends Context.Service<ConversationObjects, ObjectStore>()(
  "watashi-mcp/conversation/conversation-objects.server/ConversationObjects",
) {}
