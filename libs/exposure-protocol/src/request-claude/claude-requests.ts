/** @hime5 exposure-protocol.request-claude.claude-requests.claude-request */
export type ClaudeRequest = Readonly<{ text: string; sender: string }>;

/** @hime5 exposure-protocol.request-claude.claude-requests.claude-requests-rpc */
export interface ClaudeRequestsRpc extends Rpc.WorkerEntrypointBranded {
  send: (request: ClaudeRequest) => Promise<Readonly<{ id: number; woke: string }>>;
}
