use std::sync::Arc;

use realfft::RealFftPlanner;
use realfft::num_complex::Complex;

use crate::config::FPS;

pub(crate) const SAMPLE_RATE: usize = 22050;
pub(crate) const HOP: usize = SAMPLE_RATE / FPS;
pub(crate) const N_FFT: usize = 2048;
pub(crate) const AMIN: f64 = 1e-10;

fn hz_to_mel(hz: f64) -> f64 {
    let (linear, min_log_hz, min_log_mel) = (200.0 / 3.0, 1000.0, 15.0);
    let step = 6.4_f64.ln() / 27.0;
    if hz >= min_log_hz {
        min_log_mel + (hz / min_log_hz).ln() / step
    } else {
        hz / linear
    }
}

fn mel_to_hz(mel: f64) -> f64 {
    let (linear, min_log_hz, min_log_mel) = (200.0 / 3.0, 1000.0, 15.0);
    let step = 6.4_f64.ln() / 27.0;
    if mel >= min_log_mel {
        min_log_hz * (step * (mel - min_log_mel)).exp()
    } else {
        mel * linear
    }
}

pub(crate) fn mel_filters(bands: usize) -> Vec<Vec<f64>> {
    let bins = N_FFT / 2 + 1;
    let top = hz_to_mel(SAMPLE_RATE as f64 / 2.0);
    let edges: Vec<f64> = (0..bands + 2)
        .map(|index| mel_to_hz(top * index as f64 / (bands + 1) as f64))
        .collect();
    let frequency = |bin: usize| bin as f64 * SAMPLE_RATE as f64 / N_FFT as f64;
    (0..bands)
        .map(|band| {
            let (low, middle, high) = (edges[band], edges[band + 1], edges[band + 2]);
            let norm = 2.0 / (high - low);
            (0..bins)
                .map(|bin| {
                    let lower = (frequency(bin) - low) / (middle - low);
                    let upper = (high - frequency(bin)) / (high - middle);
                    lower.min(upper).max(0.0) * norm
                })
                .collect()
        })
        .collect()
}

pub(crate) fn power_spectrogram(signal: &[f64]) -> Vec<Vec<f64>> {
    let half = N_FFT / 2;
    let mut padded = vec![0.0; half];
    padded.extend_from_slice(signal);
    padded.extend(std::iter::repeat_n(0.0, half));
    let window: Vec<f64> = (0..N_FFT)
        .map(|index| 0.5 - 0.5 * (std::f64::consts::TAU * index as f64 / N_FFT as f64).cos())
        .collect();
    let fft: Arc<dyn realfft::RealToComplex<f64>> = RealFftPlanner::new().plan_fft_forward(N_FFT);
    let mut spectrum = vec![Complex::default(); half + 1];
    (0..=signal.len() / HOP)
        .map(|frame| {
            let mut chunk: Vec<f64> = padded[frame * HOP..frame * HOP + N_FFT]
                .iter()
                .zip(&window)
                .map(|(sample, weight)| sample * weight)
                .collect();
            fft.process(&mut chunk, &mut spectrum).expect("長さは固定");
            spectrum.iter().map(Complex::norm_sqr).collect()
        })
        .collect()
}

pub(crate) fn mel(power: &[Vec<f64>], bands: usize) -> Vec<Vec<f64>> {
    let filters = mel_filters(bands);
    power
        .iter()
        .map(|frame| {
            filters
                .iter()
                .map(|filter| filter.iter().zip(frame).map(|(w, p)| w * p).sum())
                .collect()
        })
        .collect()
}

pub(crate) fn decibels(value: f64) -> f64 {
    10.0 * value.max(AMIN).log10()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn slaney_mel_scale_round_trips() {
        for hz in [0.0, 440.0, 1000.0, 8000.0] {
            assert!((mel_to_hz(hz_to_mel(hz)) - hz).abs() < 1e-6);
        }
        assert!((hz_to_mel(1000.0) - 15.0).abs() < 1e-12);
    }
}
