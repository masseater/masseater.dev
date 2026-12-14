import { Array as Arr, Effect, Schema, pipe, Result } from "effect";
import { parseCertificate, parseKey } from "sshpk";
import type { TestContext } from "vite-plus/test";
import { expect, test } from "vite-plus/test";

import { authorizedKey, signCertificate } from "#/ssh-certificate.ts";

import { SSH_CA, signingKey } from "./signing-keys.ts";

const fails = <Value, Failure>(effect: Effect.Effect<Value, Failure>): Effect.Effect<boolean> =>
  effect.pipe(Effect.result, Effect.map(Result.isFailure));

/** @hime5 repositories.ssh-certificate.test.issued-at */
const ISSUED_AT = 1_800_000_000_000;

/** @hime5 repositories.ssh-certificate.test.lifetime-seconds */
const LIFETIME_SECONDS = 3600;

/** @hime5 repositories.ssh-certificate.test.ms-per-second */
const MS_PER_SECOND = 1000;

/** @hime5 repositories.ssh-certificate.test.key-id */
const KEY_ID = "sundries";

/** @hime5 repositories.ssh-certificate.test.principal */
const PRINCIPAL = "u1";

const generateKey = (
  appStore: TestContext["appStore"],
): ReturnType<ReturnType<typeof signingKey>> => signingKey(SSH_CA)(appStore().env);

/** @hime5 repositories.ssh-certificate.test.extension-names */
const ExtensionNames = Schema.Array(Schema.Struct({ name: Schema.String }));

const extensionNames = Schema.decodeUnknownEffect(ExtensionNames);

/** @hime5 repositories.ssh-certificate.test.issue */
const issue = Effect.fn("issue")(function* issued(appStore: TestContext["appStore"]) {
  const ca = yield* generateKey(appStore);
  const subject = yield* generateKey(appStore);
  const publicKey = yield* authorizedKey(subject);
  const caLine = yield* authorizedKey(ca);
  const signed = yield* signCertificate({
    ca,
    publicKey,
    keyId: KEY_ID,
    principals: [PRINCIPAL],
    issuedAt: ISSUED_AT,
    lifetimeSeconds: LIFETIME_SECONDS,
  });
  const certificate = parseCertificate(signed, "openssh");
  const subjectKey = parseKey(publicKey, "ssh");
  const extensions = yield* extensionNames(certificate.getExtensions());
  return {
    signedByCa: certificate.isSignedByKey(parseKey(caLine, "ssh")),
    signedBySubject: certificate.isSignedByKey(subjectKey),
    certifiedKey: certificate.subjectKey.fingerprint("sha256").toString(),
    subjectKey: subjectKey.fingerprint("sha256").toString(),
    principals: pipe(
      certificate.subjects,
      Arr.map((identity) => identity.uid),
    ),
    lifetimeMs: certificate.validUntil.getTime() - certificate.validFrom.getTime(),
    extensions: pipe(
      extensions,
      Arr.map((extension) => extension.name),
    ),
  };
});

test("CA の鍵で署名を確かめられる利用者の証明書を作る", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* certifies() {
      const issued = yield* issue(appStore);

      expect(issued.signedByCa).toBe(true);
      expect(issued.signedBySubject).toBe(false);
      expect(issued.certifiedKey).toBe(issued.subjectKey);
      expect(issued.principals).toStrictEqual([PRINCIPAL]);
      expect(issued.lifetimeMs).toBeGreaterThan(LIFETIME_SECONDS * MS_PER_SECOND);
      expect(issued.extensions).toStrictEqual(["permit-pty", "permit-user-rc"]);
    }),
  ));

test("ed25519 でない公開鍵には証明書を出さない", ({ appStore }) =>
  Effect.runPromise(
    Effect.gen(function* refusesRsa() {
      const ca = yield* generateKey(appStore);
      const refused = yield* fails(
        signCertificate({
          ca,
          publicKey: "ssh-rsa AAAAB3NzaC1yc2EAAAADAQABAAABAQ== someone",
          keyId: KEY_ID,
          principals: [PRINCIPAL],
          issuedAt: ISSUED_AT,
          lifetimeSeconds: LIFETIME_SECONDS,
        }),
      );

      expect(refused).toBe(true);
    }),
  ));
