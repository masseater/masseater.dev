import { Option, pipe, Schema, String as Str } from "effect";

const ENTITY_KINDS = ["video", "song", "person"] as const;

export type EntityKind = (typeof ENTITY_KINDS)[number];

export type EntityKey = Readonly<{ kind: EntityKind; id: number }>;

const SEPARATOR = ":";

const KeyParts = Schema.Tuple([Schema.Literals(ENTITY_KINDS), Schema.FiniteFromString]);

const decodeParts = Schema.decodeUnknownOption(KeyParts);

export const keyText = ({ kind, id }: EntityKey): string => `${kind}${SEPARATOR}${id.toString()}`;

export const parseKey = (text: string): Option.Option<EntityKey> =>
  pipe(
    decodeParts(Str.split(text, SEPARATOR)),
    Option.map(([kind, id]) => ({ kind, id })),
  );
