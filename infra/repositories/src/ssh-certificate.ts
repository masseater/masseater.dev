import { Array as Arr, Effect, Option, Schema, String as Str, pipe } from "effect";
import { Base64 } from "effect/encoding";

/** @hime5 repositories.ssh-certificate.key-type */
const KEY_TYPE = "ssh-ed25519";

/** @hime5 repositories.ssh-certificate.cert-type */
const CERT_TYPE = "ssh-ed25519-cert-v01@openssh.com";

/** @hime5 repositories.ssh-certificate.ssh-algorithm */
export const SSH_ALGORITHM = "Ed25519";

/** @hime5 repositories.ssh-certificate.public-key-bytes */
const PUBLIC_KEY_BYTES = 32;

/** @hime5 repositories.ssh-certificate.nonce-bytes */
const NONCE_BYTES = 32;

/** @hime5 repositories.ssh-certificate.user-cert */
const USER_CERT = 1;

/** @hime5 repositories.ssh-certificate.uint32-bytes */
const UINT32_BYTES = 4;

/** @hime5 repositories.ssh-certificate.uint64-bytes */
const UINT64_BYTES = 8;

/** @hime5 repositories.ssh-certificate.ms-per-second */
const MS_PER_SECOND = 1000;

/** @hime5 repositories.ssh-certificate.clock-skew-seconds */
const CLOCK_SKEW_SECONDS = 60;

/** @hime5 repositories.ssh-certificate.blob-start */
const BLOB_START = 0;

/** @hime5 repositories.ssh-certificate.encoded-field */
const ENCODED_FIELD = 1;

/** @hime5 repositories.ssh-certificate.extensions */
const EXTENSIONS = ["permit-pty", "permit-user-rc"] as const;

const taggedError = Schema.TaggedError;

export class SshCertificateFailed extends taggedError<
  SshCertificateFailed,
  { readonly brand: unique symbol }
>()("SshCertificateFailed", { message: Schema.String }) {}

const failedWith = (message: string) => (): SshCertificateFailed =>
  SshCertificateFailed.make({ message });

export type SigningPair = Readonly<CryptoKeyPair>;

/** @hime5 repositories.ssh-certificate.certificate-request */
export type CertificateRequest = Readonly<{
  ca: SigningPair;
  publicKey: string;
  keyId: string;
  principals: readonly string[];
  issuedAt: number;
  lifetimeSeconds: number;
}>;

/** @hime5 repositories.ssh-certificate.encoder */
const encoder = new TextEncoder();

/** @hime5 repositories.ssh-certificate.decoder */
const decoder = new TextDecoder();

const concat = (parts: readonly Uint8Array[]): Uint8Array => {
  const joined = new Uint8Array(
    Arr.reduce(parts, BLOB_START, (total, part) => total + part.length),
  );
  Arr.reduce(parts, BLOB_START, (offset, part) => {
    joined.set(part, offset);
    return offset + part.length;
  });
  return joined;
};

const uint32 = (value: number): Uint8Array => {
  const bytes = new Uint8Array(UINT32_BYTES);
  new DataView(bytes.buffer).setUint32(BLOB_START, value);
  return bytes;
};

const uint64 = (value: number): Uint8Array => {
  const bytes = new Uint8Array(UINT64_BYTES);
  new DataView(bytes.buffer).setBigUint64(BLOB_START, BigInt(value));
  return bytes;
};

const bytesString = (bytes: Uint8Array): Uint8Array => concat([uint32(bytes.length), bytes]);

const textString = (text: string): Uint8Array => bytesString(encoder.encode(text));

const packed = (parts: readonly Uint8Array[]): Uint8Array => bytesString(concat(parts));

const keyBlob = (raw: Uint8Array): Uint8Array => concat([textString(KEY_TYPE), bytesString(raw)]);

const readString = (
  blob: Uint8Array,
  offset: number,
): Option.Option<Readonly<{ value: Uint8Array; next: number }>> => {
  if (offset + UINT32_BYTES > blob.length) {
    return Option.none();
  }
  const length = new DataView(blob.buffer, blob.byteOffset).getUint32(offset);
  const start = offset + UINT32_BYTES;
  return Option.liftPredicate(
    { value: blob.slice(start, start + length), next: start + length },
    ({ next }) => next <= blob.length,
  );
};

const keyFields = Option.liftPredicate(
  (fields: readonly string[]): fields is readonly [string, string, ...string[]] =>
    fields.length > ENCODED_FIELD,
);

const ed25519Raw = (blob: Uint8Array): Option.Option<Uint8Array> =>
  pipe(
    readString(blob, BLOB_START),
    Option.filter(({ value }) => decoder.decode(value) === KEY_TYPE),
    Option.flatMap(({ next }) => readString(blob, next)),
    Option.filter(({ value, next }) => value.length === PUBLIC_KEY_BYTES && next === blob.length),
    Option.map(({ value }) => value),
  );

const ed25519PublicKey = (line: string): Option.Option<Uint8Array> =>
  pipe(
    Str.trim(line),
    Str.split(/\s+/u),
    keyFields,
    Option.filter(([type]) => type === KEY_TYPE),
    Option.flatMap(([, encoded]) => Option.getSuccess(Base64.decode(encoded))),
    Option.flatMap(ed25519Raw),
  );

const rawPublicKey = (ca: SigningPair): Effect.Effect<Uint8Array, SshCertificateFailed> =>
  Effect.tryPromise({
    try: () => crypto.subtle.exportKey("raw", ca.publicKey),
    catch: failedWith("the CA public key could not be exported"),
  }).pipe(Effect.map((raw) => new Uint8Array(raw)));

export const authorizedKey = (ca: SigningPair): Effect.Effect<string, SshCertificateFailed> =>
  rawPublicKey(ca).pipe(Effect.map((raw) => `${KEY_TYPE} ${Base64.encode(keyBlob(raw))}`));

/** @hime5 repositories.ssh-certificate.empty-string */
const emptyString = bytesString(new Uint8Array());

/** @hime5 repositories.ssh-certificate.packed-extensions */
const extensions = packed(
  pipe(
    EXTENSIONS,
    Arr.flatMap((name) => [textString(name), emptyString]),
  ),
);

const nonce = (): Uint8Array => bytesString(crypto.getRandomValues(new Uint8Array(NONCE_BYTES)));

const toBeSigned = (
  request: CertificateRequest,
  parts: Readonly<{ subject: Uint8Array; caKey: Uint8Array }>,
): Uint8Array => {
  const issuedSeconds = Math.floor(request.issuedAt / MS_PER_SECOND);
  const principals = packed(pipe(request.principals, Arr.map(textString)));
  return concat([
    textString(CERT_TYPE),
    nonce(),
    bytesString(parts.subject),
    uint64(request.issuedAt),
    uint32(USER_CERT),
    textString(request.keyId),
    principals,
    uint64(issuedSeconds - CLOCK_SKEW_SECONDS),
    uint64(issuedSeconds + request.lifetimeSeconds),
    packed([]),
    extensions,
    packed([]),
    bytesString(keyBlob(parts.caKey)),
  ]);
};

export const signCertificate = (
  request: CertificateRequest,
): Effect.Effect<string, SshCertificateFailed> =>
  Effect.gen(function* sign() {
    const subject = yield* pipe(
      ed25519PublicKey(request.publicKey),
      Effect.fromOption,
      Effect.mapError(failedWith("the public key is not an ssh-ed25519 key")),
    );
    const caKey = yield* rawPublicKey(request.ca);
    const signed = toBeSigned(request, { subject, caKey });
    const signature = yield* Effect.tryPromise({
      try: () => crypto.subtle.sign(SSH_ALGORITHM, request.ca.privateKey, new Uint8Array(signed)),
      catch: failedWith("the certificate could not be signed"),
    });
    const signatureBlob = packed([textString(KEY_TYPE), bytesString(new Uint8Array(signature))]);
    return `${CERT_TYPE} ${Base64.encode(concat([signed, signatureBlob]))} ${request.keyId}`;
  });
