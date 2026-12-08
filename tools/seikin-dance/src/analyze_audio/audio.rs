use std::path::Path;

use anyhow::{Result, ensure};

use super::beat::beats;
use super::spectrum::{AMIN, HOP, N_FFT, SAMPLE_RATE, decibels, mel, power_spectrogram};
use crate::clip::decode;
use crate::config::START;

const BANDS: usize = 8;
const FLOOR_DB: f64 = 60.0;
const LEVEL_FLOOR: f64 = 1e-6;
const THOUSANDTHS: f64 = 1e3;

pub(crate) struct Sound {
    pub(crate) levels: Vec<Vec<f64>>,
    pub(crate) beats: Vec<f64>,
}

fn thousandths(value: f64) -> f64 {
    (value * THOUSANDTHS).round() / THOUSANDTHS
}

fn rms(signal: &[f64]) -> Vec<f64> {
    let half = N_FFT / 2;
    (0..=signal.len() / HOP)
        .map(|frame| {
            let center = frame * HOP;
            let from = center.saturating_sub(half);
            let to = (center + half).min(signal.len());
            let energy: f64 = signal[from..to].iter().map(|sample| sample * sample).sum();
            (energy / N_FFT as f64).sqrt()
        })
        .collect()
}

pub(crate) fn levels(signal: &[f64], count: usize) -> Vec<Vec<f64>> {
    let bands = mel(&power_spectrogram(signal), BANDS);
    let loudest = bands.iter().flatten().copied().fold(AMIN, f64::max);
    let level = rms(signal);
    let peak = level.iter().copied().fold(LEVEL_FLOOR, f64::max);
    level
        .iter()
        .zip(&bands)
        .take(count)
        .map(|(level, frame)| {
            let shades = frame.iter().map(|value| {
                let db = decibels(*value) - decibels(loudest);
                thousandths(((db + FLOOR_DB) / FLOOR_DB).clamp(0.0, 1.0))
            });
            std::iter::once(thousandths(level / peak))
                .chain(shades)
                .collect()
        })
        .collect()
}

pub(crate) fn analyze(source: &Path, count: usize) -> Result<Sound> {
    let rate = SAMPLE_RATE.to_string();
    let raw = decode(source, &["-ac", "1", "-ar", &rate, "-f", "f32le"])?;
    ensure!(!raw.is_empty(), "{} に音が無い", source.display());
    let signal: Vec<f64> = raw
        .as_chunks::<4>()
        .0
        .iter()
        .map(|bytes| f64::from(f32::from_le_bytes(*bytes)))
        .collect();
    let beats = beats(&signal)
        .into_iter()
        .map(|frame| thousandths(START + (frame * HOP) as f64 / SAMPLE_RATE as f64))
        .collect();
    Ok(Sound {
        levels: levels(&signal, count),
        beats,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn tone(hz: f64, seconds: f64) -> Vec<f64> {
        let length = (seconds * SAMPLE_RATE as f64) as usize;
        (0..length)
            .map(|index| (std::f64::consts::TAU * hz * index as f64 / SAMPLE_RATE as f64).sin())
            .collect()
    }

    #[test]
    fn a_low_tone_lights_the_lowest_band_only() {
        let rows = levels(&tone(200.0, 1.0), 30);
        let middle = &rows[15];
        assert!((middle[0] - 1.0).abs() < 0.01, "{middle:?}");
        assert!(middle[1] > 0.99, "{middle:?}");
        assert!(middle[8] < 0.01, "{middle:?}");
    }

    #[test]
    fn frames_follow_the_hop_with_centered_padding() {
        let signal = tone(440.0, 2.0);
        assert_eq!(power_spectrogram(&signal).len(), signal.len() / HOP + 1);
        assert_eq!(rms(&signal).len(), signal.len() / HOP + 1);
    }
}
