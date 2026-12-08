use std::process::ExitCode;

mod cli;
mod compare_renders;
mod drive_editor;

fn main() -> ExitCode {
    cli::run_all()
}
