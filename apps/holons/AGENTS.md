# holons

This workspace is `masseater.dev/holons`, a static page with the zoomable figure of the owner's nested holons.

Keep the contents of `public/index.html` byte for byte as drawn.

`public/index.html` is the only source of the figure. The artifact on claude.ai shows the same page without the document wrapper. Change the zoom code and the drawing in this file, then publish the artifact from it, so that no copy behaves differently.

To make the artifact file, drop the doctype, the `html`, `head` and `body` tags, and the charset and viewport metas. Put the `title` first and add `<meta name="claude:viewport-fit-sides" content="cover">` after it.
