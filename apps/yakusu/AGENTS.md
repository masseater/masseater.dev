# yakusu

This workspace is yakusu, a desktop app that translates text with PLaMo 3 Translate on the user's own PC.

- Do not put the model or llama-server in the repository or the installer.
- Check translation with the real model by running `cargo test -p yakusu --lib -- --ignored translates_with_the_downloaded_model`.
- Following the PLaMo Community License, show "Built with PLaMo" in the app and put a copy of the license in the installer. Names of distributed derived models start with "PLaMo".
- Do not use the Google logo, name or assets. The UI is two panes.
- Download the model on the first launch from Hugging Face and keep it only if its sha256 equals the one pinned in `src-tauri/src/entities/engine/model.rs`. Place it at `models/<sha256>.gguf` in the data folder. Pin the llama.cpp release and the model revision with sha256 in the scripts.
- Keep only the libraries that `llama-server` and `ggml-cpu` reference by name. On macOS, `libggml` links `libggml-rpc` directly, so never exclude rpc by name.
