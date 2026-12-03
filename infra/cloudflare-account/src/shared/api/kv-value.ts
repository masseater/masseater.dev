import { Resource as defineResource } from "alchemy";
import type { Redacted } from "effect";

const KV_VALUE = "MasseaterDev.KvValue";

export type KvValueResource = defineResource<
  typeof KV_VALUE,
  Readonly<{ namespaceId: string; key: string; value: Redacted.Redacted }>,
  Readonly<{ accountId: string; namespaceId: string; key: string }>
>;

export const KvValue = defineResource<KvValueResource>(KV_VALUE);
