import { skillCatalog } from "@masseater.dev/mcp-tool-call";

const BODY = `# Registering medleys in med-db

med-db lists which songs and videos were used in Niconico medleys and collaborations.

## Registering a video

- Call \`find_catalog\` with the title or the video id first. If the video exists, \`register_video\` with the same URL replaces its part table, so it is safe to call again after a failure.
- Call \`register_video\` once with the whole part table in order. Give songs and people by name. They are matched by title, alias or name, and created when nothing matches.
- Read \`created\` in the result. A created song or person that should have matched an existing one is a spelling variant: \`correct_entry\` the existing song with \`addAliases\`, or \`merge_entries\` the duplicate.

## Filling part tables from the community song list

- \`import_sheet_parts\` reads the community song list ("ニコニコメドレーシリーズに使用された曲の一覧") and fills the part table of registered videos that have none, up to \`limit\` videos a call. Repeat it until \`remaining\` is 0. Videos that already have parts are never touched.
- The list gives which songs a work uses but not their order. The video note says so, and the part numbers of such a video carry no meaning. Replace them with \`register_video\` once an ordered table is known.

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
