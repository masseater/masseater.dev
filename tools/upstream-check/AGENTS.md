# upstream-check

This workspace runs `msch audit` over main of every public repository of the owner that has no `daily` workflow of its own, so that a repository split off keeps being watched without one.

- `msch audit` runs fu4 with the config of each repository and reads how long a version has been on main, so every checkout gets its whole history first, and its packages when it has a `package.json`.
- All checkouts go into one `msch audit`, because it compares the inputs that callers in different repositories pass.
- A finding does not fail the task, because the daily audit reads the findings from the log. A repository that cannot be prepared and an audit that ends without saying what it found do.
