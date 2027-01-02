import { PrivateKey, PrivateKeyInfo } from "@peculiar/asn1-pkcs8";
import { rsaEncryption } from "@peculiar/asn1-rsa";
import { AsnConvert } from "@peculiar/asn1-schema";
import { Array as Arr, Effect, Option, String as Str, pipe } from "effect";
import { Base64 } from "effect/encoding";
import type { EncodingError } from "effect/encoding/EncodingError";

/** @hime5 repositories.pkcs8.pem-armor */
const PEM_ARMOR = "-----";

/** @hime5 repositories.pkcs8.pkcs8-label */
const PKCS8_LABEL = "PRIVATE KEY";

/** @hime5 repositories.pkcs8.pkcs8-header */
const PKCS8_HEADER = `-----BEGIN ${PKCS8_LABEL}-----`;

const stripPemArmor = (pem: string): string =>
  pipe(
    pem,
    Str.split("\n"),
    Arr.map(Str.trim),
    Arr.filter((line) => Str.isNonEmpty(line) && !Str.startsWith(PEM_ARMOR)(line)),
    Arr.join(""),
  );

const wrapPkcs1 = (pkcs1: string): Effect.Effect<string, EncodingError> =>
  pipe(
    pkcs1,
    stripPemArmor,
    Base64.decode,
    Effect.fromResult,
    Effect.map(
      (der) =>
        new PrivateKeyInfo({ privateKeyAlgorithm: rsaEncryption, privateKey: new PrivateKey(der) }),
    ),
    Effect.map((info) => Base64.encode(new Uint8Array(AsnConvert.serialize(info)))),
    Effect.map((body) => `-----BEGIN ${PKCS8_LABEL}-----\n${body}\n-----END ${PKCS8_LABEL}-----`),
  );

export const toPkcs8 = (pem: string): Effect.Effect<string, EncodingError> =>
  Option.match(Option.liftPredicate(pem, Str.includes(PKCS8_HEADER)), {
    onSome: Effect.succeed,
    onNone: () => wrapPkcs1(pem),
  });
