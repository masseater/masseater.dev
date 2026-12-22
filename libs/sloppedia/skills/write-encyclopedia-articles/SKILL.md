---
name: write-encyclopedia-articles
description: >
  Use when writing the frontmatter of an article for a site built with @r_masseater/sloppedia, or
  when articlesOf rejects an article or lists the wrong ones. Covers the fields (title,
  description, date and updated as YYYY-MM-DD, tags, published, infobox rows), how articlesOf turns
  a map of file paths into the article list, and the rules that published is required, a dropped
  draft is still validated and the file name is the slug.
---

# write-encyclopedia-articles

This skill exists to let an AI write the frontmatter of a sloppedia article so that `articlesOf` accepts it and lists the article where it belongs, so that no article fails the schema or lands in the wrong place because a field was read differently than the author meant.

## Setup

```sh
vp add @r_masseater/sloppedia @r_masseater/plover effect
```

`@r_masseater/plover` and `effect` are peers. Do not add `@distilled.cloud/cloudflare` to an app that does not import it. The package manager installs this peer by itself, and a version pinned in the app can move ahead of the one that Alchemy uses, which makes the deployment fail.

`@r_masseater/sloppedia/schema` exports only `frontmatterSchema`, `articleSchema` and `articlesOf`, for code that reads articles without the views.

## Core patterns

### Write the frontmatter

Every article file starts with this frontmatter. The dates and the infobox values are quoted so that they stay strings.

```markdown
---
title: Espresso
description: A strong coffee made under pressure.
date: "2026-03-02"
updated: "2026-03-09"
tags: [Coffee]
published: true
infobox:
  - label: Origin
    value: Italy
    href: https://en.wikipedia.org/wiki/Italy
  - label: First machine
    value: "1901"
---
```

- `title` and `description` are strings.
- `date` is the day the article was written and `updated` the day of its last edit. Both are `YYYY-MM-DD` strings of a real day, so `2026-02-30` fails.
- `tags` is a list of strings and may be left out. Each tag is a category, and the category index lists the articles under each tag, sorted by title.
- `published` is a boolean and cannot be left out. `false` keeps the article out of the list.
- `infobox` is a list of rows and may be left out. A row has a string `label`, a string `value` and an optional `href` that turns the value into an external link. The infobox is shown only when it has rows.
- Fields that the schema does not know are ignored.

When the build of a site fills `date` and `updated` in itself, the file leaves them out. The object that reaches `articlesOf` still carries both.

### Turn the files into the article list

`articlesOf` takes an object that maps the path of each article file to its frontmatter, such as the one that Vite's `import.meta.glob` builds, and returns an Effect of the articles.

```ts
import { articlesOf } from "@r_masseater/sloppedia";
import { Effect } from "effect";

const articles = await Effect.runPromise(
  articlesOf({
    "content/espresso.md": espressoFrontmatter,
    "content/moka-pot.mdx": mokaPotFrontmatter,
  }),
);
```

- The slug is the last segment of the path without `.md` or `.mdx`, so `content/moka-pot.mdx` is `moka-pot`.
- Articles with `published: false` are left out. Their frontmatter is still validated, so a draft needs every required field too.
- The list is ordered by `date`, newest first.
- Each article has `slug`, `title`, `description`, `date`, `updated`, `tags` and `infobox`. `published` is not part of it.
- One frontmatter that does not match the schema fails the whole call with a `SchemaError`. Its message names the field, such as `at ["published"]`.

## Common mistakes

### HIGH: Leaving published out

`published` has no default. An article without it fails `articlesOf` with a `SchemaError` at `["published"]`, and so does `published: "true"`. Write `published: true`, or `published: false` for a draft.

### HIGH: Writing a date in another form

`date` and `updated` accept only `YYYY-MM-DD`. `2026/03/02`, `2026-3-2` and days that do not exist fail with a `SchemaError` at the field.

### HIGH: Letting YAML read an infobox value as a number

`value: 1901` is a number, and the schema wants a string, so `articlesOf` fails at `["infobox"][0]["value"]`. Quote it as `"1901"`.

### MEDIUM: Naming the file with another extension

Only `.md` and `.mdx` are removed. `moka-pot.markdown` gets the slug `moka-pot.markdown`, and the pages link to that.

### MEDIUM: Putting the day of the last edit in date

The list is ordered by `date`, so an article whose `date` holds the day of its last edit moves ahead of the articles written after it. Keep `date` as the day of writing; `updated` is the day that the article page shows as its last update.
