# @masseater.dev/effect2rs

This workspace generates serde Rust types from Effect Schema by walking Effect's SchemaRepresentation. `tools/protocol-codegen` calls it and writes the output.

The freshness check and the check for hand-written duplicates of generated names are features of this workspace (`checkRust`), not msch checks, because the owner asked for it explicitly. (owner, 2026-11-15) Effect's `Schema.brand` does not remain in the AST, so an identifier-carrying primitive becomes a `pub type` alias. Effect silently renames two different schemas with the same name to `Name_1`, so effect2rs reports it as an error. Every struct and union that goes to Rust needs an identifier. Add generated files to `linguist-generated` in `.gitattributes`, or msch's comment check fails on them.
