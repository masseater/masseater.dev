import { Option, Schema, pipe } from "effect";

const getItem = Option.liftThrowable((key: string) => localStorage.getItem(key));

const setItem = Option.liftThrowable((key: string, text: string): string => {
  localStorage.setItem(key, text);
  return text;
});

const readText = (key: string): Option.Option<string> =>
  pipe(getItem(key), Option.flatMap(Option.fromNullishOr));

const decoderOf = <Type>(
  schema: Schema.Codec<Type, unknown>,
): ((text: string) => Option.Option<Type>) =>
  Schema.decodeUnknownOption(Schema.fromJsonString(schema));

const read = <Type>(key: string, schema: Schema.Codec<Type, unknown>): Option.Option<Type> =>
  pipe(readText(key), Option.flatMap(decoderOf(schema)));

const write = <Type>(
  key: string,
  schema: Schema.Codec<Type, unknown>,
  value: Type,
): Option.Option<string> =>
  pipe(
    Schema.encodeOption(Schema.fromJsonString(schema))(value),
    Option.flatMap((text) => setItem(key, text)),
  );

/** @hime5 utsushimi.storage.storage */
export const Storage = { readText, writeText: setItem, read, write };
