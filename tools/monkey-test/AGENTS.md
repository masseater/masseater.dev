# monkey-test

This workspace monkey-tests everything the owner runs, every day: the published CLIs, the public pages, the desktop screens and the MCP tools. It also black-box tests the tools that generate output from user input, such as the documentation site that `intent-book` builds, by feeding them what a user would get wrong: extremely long names and unbroken strings, huge tables, deep nesting, empty fields, odd Unicode and many pages, then checking how the output looks at phone, tablet and desktop widths in light and dark. Do not keep a hand-written list of targets.
