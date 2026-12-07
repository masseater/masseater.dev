---
name: extract-invoice-fields
description: >
  Use when reading the issuer, issue date, total, tax or registration number from an invoice or
  receipt image with @r_masseater/ocr-decide: extract, the three methods, decision model choice,
  custom fields and the OpenRouter layer. Also use when comparing OCR plus decision models against
  sending the image to a vision model.
---

# extract-invoice-fields

`extract` reads fields from an invoice or receipt image.
With the decision methods it runs OCR on the image and lets a decision model pick the OCR line that holds each field.
The answer is therefore always text that is on the page. The models run on OpenRouter.

## Setup

```sh
npm install @r_masseater/ocr-decide effect
export OPENROUTER_API_KEY=sk-or-...
```

`openRouter` reads `OPENROUTER_API_KEY`. `openRouterWithKey(key)` takes the key directly.

In a browser page, add `BROWSER_SOURCES` to the page's Content Security Policy. It lists the WebAssembly permission, the OCR scripts and language data that tesseract.js loads from jsDelivr, the blob worker it starts and OpenRouter.

## Extract the fields

```ts
import { readFile } from "node:fs/promises";

import {
  DEFAULT_DECISION_MODEL,
  INVOICE_FIELDS,
  extract,
  openRouter,
} from "@r_masseater/ocr-decide";
import { Effect } from "effect";

const image = new Uint8Array(await readFile("receipt.jpg"));

const extraction = await Effect.runPromise(
  extract({
    image,
    fields: INVOICE_FIELDS,
    method: "ocr-decision",
    model: DEFAULT_DECISION_MODEL,
  }).pipe(Effect.provide(openRouter)),
);

for (const [id, value] of Object.entries(extraction.values)) {
  console.log(id, value.status === "found" ? value.text : "missing");
}
console.log(extraction.costUsd);
```

## Choose a method

| Method                | What it does                                                  |
| --------------------- | ------------------------------------------------------------- |
| `ocr-decision`        | OCR, then a decision model picks the line for each field      |
| `ocr-reread-decision` | Same, but lines read with low confidence are read again first |
| `image-generation`    | Sends the image to a vision model, which writes the values    |

`DECISION_MODELS` lists the decision models the package supports. `CUTOFF` is the probability a line needs before it counts as the answer; below it the field is `missing`.

## Custom fields

A field is `{ id, label, description }`.
The description tells the model what the field is and what it is not.
An example is "the total including tax, not the subtotal". Write it the same way for fields of your own.

This skill describes [`src/app/index.ts`](../../src/app/index.ts), [`src/features/extract-fields`](../../src/features/extract-fields), [`src/entities/fragment`](../../src/entities/fragment) and [`src/shared/api`](../../src/shared/api).
