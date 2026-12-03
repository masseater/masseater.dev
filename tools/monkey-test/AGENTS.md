# monkey-test

This workspace monkey-tests everything the owner runs, every day: the published CLIs, the public pages, the desktop screens and the MCP tools. It also black-box tests the tools that generate output from user input, such as the documentation site that `intent-book` builds, by feeding them what a user would get wrong: extremely long names and unbroken strings, huge tables, deep nesting, empty fields, odd Unicode and many pages, then checking how the output looks at phone, tablet and desktop widths in light and dark. Do not keep a hand-written list of targets.

`monkey-test --seed <n>` repeats a run with the same random choices. To test the tools of an MCP server that only the portal reaches, write the server's read-only tools to a file and run `monkey-test --portal-tools <file> --portal-server <server> --seed <n>`, which prints a plan of calls. Run the plan through the portal, save the results and run the same command with `--portal-outcomes <file>` added to judge them.
