use std::process::ExitCode;

mod cli;
mod plugin;

fn main() -> ExitCode {
    cli::run()
}
