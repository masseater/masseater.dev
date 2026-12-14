import type { LocalizedText, RichPart } from "@masseater.dev/plover";
import { Array as Arr, Option, Record as Rec, pipe } from "effect";

import {
  CC_BY_URL,
  GOOGLE_PRIVACY_URL,
  NICO_SNAPSHOT_URL,
  SOURCE_URL,
  VOCADB_URL,
  YOUTUBE_TERMS_URL,
} from "#/config/index.ts";
import { messages } from "#/messages.ts";

/**
 * @hime5 nimado.content.segment
 * @stability experimental
 */
export type Segment = Readonly<{ text: LocalizedText; href: Option.Option<string> }>;

/**
 * @hime5 nimado.content.about-section
 * @stability experimental
 */
export interface AboutSection {
  readonly key: string;
  readonly title: LocalizedText;
  readonly paragraphs: readonly (readonly Segment[])[];
}

/** @hime5 nimado.content.links */
const LINKS: Readonly<Record<string, string>> = {
  vocadb: VOCADB_URL,
  ccBy: CC_BY_URL,
  nicoApi: NICO_SNAPSHOT_URL,
  youtubeTerms: YOUTUBE_TERMS_URL,
  googlePrivacy: GOOGLE_PRIVACY_URL,
  github: SOURCE_URL,
};

const linked = (parts: readonly RichPart<LocalizedText>[]): readonly Segment[] =>
  pipe(
    parts,
    Arr.map(({ text, tag }) => ({
      text,
      href: pipe(
        tag,
        Option.flatMap((name) => Rec.get(LINKS, name)),
      ),
    })),
  );

/** @stability experimental */
export const sectionsOf = (): readonly AboutSection[] => [
  {
    key: "data",
    title: messages.text("aboutDataTitle"),
    paragraphs: [
      linked(messages.rich("aboutData")),
      linked(messages.rich("aboutCounts")),
      linked(messages.rich("aboutBest")),
    ],
  },
  {
    key: "youtube",
    title: messages.text("aboutYoutubeTitle"),
    paragraphs: [linked(messages.rich("aboutYoutube"))],
  },
  {
    key: "privacy",
    title: messages.text("aboutPrivacyTitle"),
    paragraphs: [linked(messages.rich("aboutPrivacy"))],
  },
  {
    key: "source",
    title: messages.text("aboutSourceTitle"),
    paragraphs: [linked(messages.rich("aboutSource"))],
  },
];
