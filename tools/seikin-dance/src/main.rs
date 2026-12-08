use anyhow::Result;

mod analyze_audio;
mod cli;
mod clip;
mod config;
mod draw_history;
mod paint_plate;
mod track_poses;

fn main() -> Result<()> {
    cli::run()
}
