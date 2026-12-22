# upstream-check

This workspace runs the watch commands of msch on main of every public repository of the owner that has no `daily` workflow of its own, so that a repository split off keeps being watched without one.

- It reports a deviation whose exit condition is met, a version that reached main and is not on npm, a new release of a reimplemented upstream, and a reference that no longer resolves.
- It runs in a bare checkout, so call only commands of msch that need no installed packages there.
- A finding does not fail the task, because the daily audit reads the findings from the log. A command that ends without saying what it found does.
