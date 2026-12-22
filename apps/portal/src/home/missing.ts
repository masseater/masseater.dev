import type { CredentialStateSchema } from "@masseater.dev/portal-protocol";
import { Array as Arr, pipe } from "effect";

type CredentialState = typeof CredentialStateSchema.Type;

export const missingOf = (states: readonly CredentialState[]): readonly CredentialState[] =>
  pipe(
    states,
    Arr.filter((state) => state.status === "missing"),
  );
