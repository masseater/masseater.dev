import characters from "./characters.json" with { type: "json" };

/** @hime5 mosaic.character.characters.character */
export interface Character {
  readonly slug: string;
  readonly name: string;
  readonly vocadbArtistId: number;
  readonly targets: readonly Readonly<{ url: string; member?: string; alphaFloor?: number }>[];
  readonly credit: string;
  readonly og: Readonly<{ left: number; top: number; width: number }>;
  readonly variants: number;
}

/** @hime5 mosaic.characters.characters */
export const CHARACTERS: readonly Character[] = characters;
