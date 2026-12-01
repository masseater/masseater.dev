import { skillCatalog } from "@masseater.dev/mcp-tool-call";

const BODY = `# Registering medleys in med-db

med-db lists which songs and videos were used in Niconico medleys and collaborations.

## Registering a video

- Call \`find_catalog\` with the title or the video id first. If the video exists, \`register_video\` with the same URL replaces its part table, so it is safe to call again after a failure.
- Call \`register_video\` once with the whole part table in order. Give songs and people by name. They are matched by title, alias or name, and created when nothing matches.
- A table of several hundred parts or more exceeds D1's limit of queries per call. Write it in chunks of about 150 parts: the first call without \`append\`, the rest with \`append: true\` and the same URL, which adds parts after the existing ones.
- Read \`created\` in the result. A created song or person that should have matched an existing one is a spelling variant: \`correct_entry\` the existing song with \`addAliases\`, or \`merge_entries\` the duplicate.

## Filling part tables from the community song list

- \`import_sheet_parts\` reads the community song list ("ニコニコメドレーシリーズに使用された曲の一覧") and fills the part table of registered videos that have none, up to \`limit\` videos a call. Repeat it until \`remaining\` is 0. Videos that already have parts are never touched.
- The list gives which songs a work uses but not their order. The part numbers of such a video carry no meaning. Replace them with \`register_video\` once an ordered table is known.

## Writing a table from a public spreadsheet

- \`import_sheet_table\` fetches a publicly readable Google Spreadsheet tab inside the Worker and writes its rows as the part table of a registered video, so a long table never passes through the caller. Give the title column, the optional staff, BPM and label columns by index, and \`matchColumn\`/\`matchValue\` when one tab holds several videos. It writes at most \`limit\` rows a call: call it again with \`from\` set to the \`next\` of the previous result until \`next\` is absent.
- \`staff\` of a part is the person in charge when the source does not split audio from video.

## What the pages derive from parts

- A song page lists the songs used right before and right after it, counted over videos whose \`partsOrdered\` is true, and the songs layered over it, found where the \`startSec\`–\`endSec\` ranges of parts overlap. Give \`startSec\` and \`endSec\` to every part of a video that layers songs.
- \`register_video\` and \`import_sheet_table\` mark the video as ordered. \`import_sheet_parts\` does not, because its part numbers carry no order. Correct a mistake with \`correct_entry\` and \`partsOrdered\`.
- The counts follow the part tables with nothing more to do: adding parts to a video updates the song pages it uses.

## Song information

- A song has free-form items by name, such as 作者, リミキサー or 発売年. Set them with \`correct_entry\` and \`facts\`, and remove one by passing \`null\` for its name. Do not put such text into \`note\`.

## Reading and fixing

- \`get_entry\` returns a song, video or person with its links, and the part ids that \`correct_entry\` needs.
- \`correct_entry\` changes only the fields you give. Pass \`null\` to clear a field.
- \`delete_entry\` on a video removes its part table. On a song it only removes the link from parts.
`;

export const medDbSkills = skillCatalog([
  {
    name: "registering-medleys",
    description:
      "How to register a medley or collab with its part table and fix duplicates in med-db",
    body: BODY,
  },
]);
