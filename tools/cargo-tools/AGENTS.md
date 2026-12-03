# @masseater.dev/cargo-tools

This workspace builds the Rust command-line tools that tasks in this repository run, such as `clap-validator` and `gungraun-runner`.

To add a tool, add it as a dependency in `Cargo.toml` with its version or tag pinned, and keep `Cargo.lock` committed.

Do not add logic to `src/lib.rs`.
