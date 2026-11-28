import { Option, pipe, Schema, String as Str } from "effect";

import { ENTRY_KINDS } from "#/entities/catalog/index.ts";
import type { EntryKind } from "#/entities/catalog/index.ts";

export type EntityKind = EntryKind;

export type EntityKey = Readonly<{ kind: EntityKind; id: number }>;

const SEPARATOR = ":";

const KeyParts = Schema.Tuple([Schema.Literals(ENTRY_KINDS), Schema.FiniteFromString]);

const decodeParts = Schema.decodeUnknownOption(KeyParts);

export const keyText = ({ kind, id }: EntityKey): string => `${kind}${SEPARATOR}${id.toString()}`;

export const parseKey = (text: string): Option.Option<EntityKey> =>
  pipe(
    decodeParts(Str.split(text, SEPARATOR)),
    Option.map(([kind, id]) => ({ kind, id })),
  );
