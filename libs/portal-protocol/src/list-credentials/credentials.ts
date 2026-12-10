import { Schema } from "effect";

/** @hime5 portal-protocol.credentials.state-schema */
export const CredentialStateSchema = Schema.Struct({
  id: Schema.String,
  kind: Schema.Literals(["key", "login"]),
  status: Schema.Literals(["stored", "missing"]),
  actionUrl: Schema.String,
});

export type CredentialState = typeof CredentialStateSchema.Type;

/** @hime5 portal-protocol.credentials.status-rpc */
export interface CredentialStatusRpc extends Rpc.WorkerEntrypointBranded {
  list: () => Promise<readonly CredentialState[]>;
}
