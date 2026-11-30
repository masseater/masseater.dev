import { Schema } from "effect";

export const CredentialStateSchema = Schema.Struct({
  id: Schema.String,
  kind: Schema.Literals(["key", "login"]),
  status: Schema.Literals(["stored", "missing"]),
  actionUrl: Schema.String,
});

export type CredentialState = typeof CredentialStateSchema.Type;

export interface CredentialStatusRpc extends Rpc.WorkerEntrypointBranded {
  list: () => Promise<readonly CredentialState[]>;
}
