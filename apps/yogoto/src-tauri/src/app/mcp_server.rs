use axum::Router;
use media_notes::{Failure, Outcome, answer};
use rmcp::handler::server::router::tool::ToolRouter;
use rmcp::handler::server::tool::schema_for_output;
use rmcp::handler::server::wrapper::Parameters;
use rmcp::model::{CallToolResult, Implementation, ServerCapabilities, ServerConfig};
use rmcp::{ErrorData, ServerHandler, tool, tool_handler, tool_router};
use schemars::{JsonSchema, Schema, SchemaGenerator, json_schema};
use serde::{Deserialize, Serialize};

use super::workshop::Workshop;
use crate::entities::model::{DEFAULT_MODEL, MODELS};
use crate::shared::protocol::{Analysis, Job, JobKind, JobState, KeySpan, Origin, Song};

pub const PORT: u16 = 47_240;

#[derive(Clone)]
pub struct Serving {
    pub workshop: Workshop,
    pub token: String,
}

fn installed_models(_: &mut SchemaGenerator) -> Schema {
    let ids: Vec<&str> = MODELS.iter().map(|model| model.id).collect();
    json_schema!({ "type": "string", "enum": ids })
}

#[derive(Deserialize, JsonSchema)]
struct ImportInput {
    #[schemars(
        description = "A YouTube, Niconico or SoundCloud link, or the absolute path of an audio file on this PC."
    )]
    location: String,
}

#[derive(Deserialize, JsonSchema)]
struct FindInput {
    #[schemars(
        description = "Text contained in the title or the artist. Omit it to list every song."
    )]
    query: Option<String>,
}

#[derive(Deserialize, JsonSchema)]
struct SongInput {
    #[schemars(description = "The song id that import_song or find_songs returned.")]
    id: String,
}

#[derive(Deserialize, JsonSchema)]
struct ReprocessInput {
    #[schemars(description = "The song id that import_song or find_songs returned.")]
    id: String,
    #[serde(default)]
    #[schemars(
        schema_with = "installed_models",
        description = "The separation model. Omit it for the default model."
    )]
    model: Option<String>,
}

#[derive(Serialize, JsonSchema)]
struct ImportOutput {
    #[schemars(description = "The id of the stored song. Pass it to get_song.")]
    song_id: String,
    title: String,
    artist: String,
    #[schemars(description = "True when the same audio was already in the library.")]
    already_imported: bool,
}

#[derive(Serialize, JsonSchema)]
struct SongSummary {
    id: String,
    title: String,
    artist: String,
    #[schemars(description = "True once at least one separation has finished.")]
    stems_ready: bool,
    #[schemars(description = "True once beats, bars and keys have been analyzed.")]
    analysis_ready: bool,
}

#[derive(Serialize, JsonSchema)]
struct FoundOutput {
    songs: Vec<SongSummary>,
}

#[derive(Serialize, JsonSchema)]
struct StemBrief {
    stem: String,
    #[schemars(description = "Absolute path of the FLAC file.")]
    path: String,
}

#[derive(Serialize, JsonSchema)]
struct SeparationBrief {
    model: String,
    #[schemars(
        description = "Stems share the sample rate, length and sample positions of the original audio."
    )]
    stems: Vec<StemBrief>,
}

#[derive(Serialize, JsonSchema)]
struct SourceBrief {
    origin: String,
    #[schemars(description = "Absolute path of the original audio, stored without re-encoding.")]
    path: String,
    sample_rate: i64,
    seconds: f64,
}

#[derive(Serialize, JsonSchema)]
struct BarBrief {
    #[schemars(description = "Start of the bar in seconds.")]
    start: f64,
    beats: i64,
    bpm: f64,
}

#[derive(Serialize, JsonSchema)]
struct AnalysisBrief {
    bars: Vec<BarBrief>,
    #[schemars(description = "Key spans counted in bars.")]
    keys: Vec<KeySpan>,
}

#[derive(Serialize, JsonSchema)]
struct JobBrief {
    kind: JobKind,
    state: JobState,
    #[schemars(description = "What the job is doing now.")]
    stage: String,
    progress: f64,
    #[schemars(description = "Why the job failed. Present only when state is failed.")]
    failure: Option<String>,
}

#[derive(Serialize, JsonSchema)]
struct SongBrief {
    id: String,
    title: String,
    artist: String,
    sources: Vec<SourceBrief>,
    separations: Vec<SeparationBrief>,
    analysis: Option<AnalysisBrief>,
    #[schemars(
        description = "Separation and analysis jobs that are queued, running or failed. Empty when nothing is pending."
    )]
    jobs: Vec<JobBrief>,
}

#[derive(Serialize, JsonSchema)]
struct ReprocessOutput {
    song_id: String,
    #[schemars(description = "The jobs now queued, in the order they run.")]
    queued: Vec<JobKind>,
}

fn origin_text(origin: &Origin) -> String {
    match origin {
        Origin::Url { url, .. } => url.clone(),
        Origin::File { name } => name.clone(),
    }
}

fn seconds(frames: i64, sample_rate: i64) -> f64 {
    let frames = u32::try_from(frames).map_or(f64::MAX, f64::from);
    let rate = u32::try_from(sample_rate).map_or(1.0, f64::from);
    frames / rate
}

fn beat_at(analysis: &Analysis, index: i64) -> Option<f64> {
    usize::try_from(index)
        .ok()
        .and_then(|index| analysis.beats.get(index).copied())
}

fn analysis_brief(analysis: &Analysis) -> AnalysisBrief {
    let bars = analysis
        .bars
        .iter()
        .filter_map(|bar| {
            let start = beat_at(analysis, bar.beat)?;
            let end = beat_at(analysis, bar.beat + bar.beats)
                .or_else(|| beat_at(analysis, bar.beat + bar.beats - 1))?;
            let spanned = if beat_at(analysis, bar.beat + bar.beats).is_some() {
                bar.beats
            } else {
                bar.beats - 1
            };
            let seconds = end - start;
            let bpm = if seconds > 0.0 {
                60.0 * f64::from(i32::try_from(spanned).unwrap_or(0)) / seconds
            } else {
                0.0
            };
            Some(BarBrief {
                start,
                beats: bar.beats,
                bpm: (bpm * 10.0).round() / 10.0,
            })
        })
        .collect();
    AnalysisBrief {
        bars,
        keys: analysis.keys.clone(),
    }
}

fn job_brief(job: Job) -> JobBrief {
    let failed = job.state == JobState::Failed;
    JobBrief {
        kind: job.kind,
        state: job.state,
        failure: failed.then(|| job.message.clone()),
        stage: if failed { String::new() } else { job.message },
        progress: job.progress,
    }
}

fn pending_jobs(jobs: Vec<Job>, song_id: &str) -> Vec<JobBrief> {
    let mut latest: Vec<Job> = Vec::new();
    for job in jobs
        .into_iter()
        .filter(|job| job.song_id.as_deref() == Some(song_id))
    {
        if latest.iter().all(|seen| seen.kind != job.kind) {
            latest.push(job);
        }
    }
    latest
        .into_iter()
        .filter(|job| job.state != JobState::Done)
        .map(job_brief)
        .collect()
}

fn brief_of(workshop: &Workshop, song: Song) -> Outcome<SongBrief> {
    let folder = workshop.library.folder(&song.id)?;
    let path = |relative: &str| folder.join(relative).to_string_lossy().into_owned();
    Ok(SongBrief {
        sources: song
            .sources
            .iter()
            .map(|source| SourceBrief {
                origin: origin_text(&source.origin),
                path: path(&source.file),
                sample_rate: source.sample_rate,
                seconds: seconds(source.frames, source.sample_rate),
            })
            .collect(),
        separations: song
            .separations
            .iter()
            .map(|separation| SeparationBrief {
                model: separation.model.clone(),
                stems: separation
                    .stems
                    .iter()
                    .map(|stem| StemBrief {
                        stem: stem.stem.clone(),
                        path: path(&stem.file),
                    })
                    .collect(),
            })
            .collect(),
        analysis: song.analysis.as_ref().map(analysis_brief),
        jobs: pending_jobs(workshop.jobs.list(), &song.id),
        id: song.id,
        title: song.title,
        artist: song.artist,
    })
}

fn matches(song: &Song, query: Option<&str>) -> bool {
    query.is_none_or(|query| {
        let query = query.to_lowercase();
        song.title.to_lowercase().contains(&query) || song.artist.to_lowercase().contains(&query)
    })
}

fn summary_of(song: Song) -> SongSummary {
    SongSummary {
        stems_ready: !song.separations.is_empty(),
        analysis_ready: song.analysis.is_some(),
        id: song.id,
        title: song.title,
        artist: song.artist,
    }
}

fn found(workshop: &Workshop, query: Option<&str>) -> Outcome<FoundOutput> {
    let songs = workshop
        .library
        .list()?
        .into_iter()
        .filter(|song| matches(song, query))
        .map(summary_of)
        .collect();
    Ok(FoundOutput { songs })
}

#[derive(Clone)]
struct Tools {
    serving: Serving,
    tool_router: ToolRouter<Self>,
}

impl Tools {
    fn song(&self, id: &str) -> Outcome<Song> {
        self.serving.workshop.library.get(id)?.ok_or_else(|| {
            Failure::new(format!(
                "no song has id {id}; call find_songs to list the ids"
            ))
        })
    }

    fn reprocess(&self, input: &ReprocessInput) -> Outcome<ReprocessOutput> {
        let song = self.song(&input.id)?;
        let model = input.model.as_deref().unwrap_or(DEFAULT_MODEL);
        self.serving.workshop.separate(&song, model)?;
        self.serving.workshop.analyze(&song)?;
        Ok(ReprocessOutput {
            song_id: song.id,
            queued: vec![JobKind::Separate, JobKind::Analyze],
        })
    }
}

#[tool_router]
impl Tools {
    fn new(serving: Serving) -> Self {
        Self {
            serving,
            tool_router: Self::tool_router(),
        }
    }

    #[tool(
        description = "Imports a song from a link or an audio file, then separates and analyzes it in the background.",
        output_schema = schema_for_output::<ImportOutput>()
    )]
    async fn import_song(
        &self,
        Parameters(input): Parameters<ImportInput>,
    ) -> Result<CallToolResult, ErrorData> {
        let outcome = self
            .serving
            .workshop
            .import_now(&input.location)
            .await
            .map(|imported| ImportOutput {
                song_id: imported.song.id,
                title: imported.song.title,
                artist: imported.song.artist,
                already_imported: imported.merged,
            });
        Ok(answer(outcome))
    }

    #[tool(
        description = "Lists the songs in the library, optionally filtered by title or artist, with whether each has stems and analysis ready.",
        annotations(read_only_hint = true),
        output_schema = schema_for_output::<FoundOutput>()
    )]
    async fn find_songs(
        &self,
        Parameters(input): Parameters<FindInput>,
    ) -> Result<CallToolResult, ErrorData> {
        Ok(answer(found(
            &self.serving.workshop,
            input.query.as_deref(),
        )))
    }

    #[tool(
        description = "Returns one song with the absolute paths of its original audio and stems, its analysis, and any separation or analysis job that is still pending or has failed.",
        annotations(read_only_hint = true),
        output_schema = schema_for_output::<SongBrief>()
    )]
    async fn get_song(
        &self,
        Parameters(input): Parameters<SongInput>,
    ) -> Result<CallToolResult, ErrorData> {
        Ok(answer(
            self.song(&input.id)
                .and_then(|song| brief_of(&self.serving.workshop, song)),
        ))
    }

    #[tool(
        description = "Separates a song again with the chosen model and then analyzes it again.",
        output_schema = schema_for_output::<ReprocessOutput>()
    )]
    async fn reprocess_song(
        &self,
        Parameters(input): Parameters<ReprocessInput>,
    ) -> Result<CallToolResult, ErrorData> {
        Ok(answer(self.reprocess(&input)))
    }
}

#[tool_handler(router = self.tool_router)]
#[expect(
    clippy::unused_async_trait_impl,
    reason = "rmcp's tool_handler generates the async handlers"
)]
impl ServerHandler for Tools {
    fn get_info(&self) -> ServerConfig {
        ServerConfig::new(ServerCapabilities::builder().enable_tools().build())
            .with_server_info(Implementation::new("yogoto", env!("CARGO_PKG_VERSION")))
    }
}

fn router(serving: Serving) -> Router {
    let token = serving.token.clone();
    desktop_shell::mcp_router(token, move || Tools::new(serving.clone()))
}

pub async fn serve(serving: Serving) -> std::io::Result<()> {
    desktop_shell::serve_mcp(PORT, router(serving)).await
}

#[cfg(test)]
mod tests {
    use std::sync::Arc;

    use tokio::net::TcpListener;

    use super::{ReprocessInput, Serving, found, pending_jobs, router};
    use crate::app::workshop::Workshop;
    use crate::entities::gpu_runtime::GpuRuntime;
    use crate::entities::job::Jobs;
    use crate::entities::song::Library;
    use crate::shared::protocol::{Job, JobKind, JobState};

    const INITIALIZE: &str = r#"{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"test","version":"0"}}}"#;

    fn workshop(root: &std::path::Path) -> Workshop {
        let library = Library::open(&root.join("library")).expect("library");
        Workshop::start(
            library,
            reqwest::Client::new(),
            root.join("cache"),
            Jobs::new(Arc::new(|| {})),
            GpuRuntime::prepare(reqwest::Client::new(), None),
        )
    }

    #[tokio::test]
    async fn answers_only_with_the_token() {
        let directory = tempfile::tempdir().expect("directory");
        let listener = TcpListener::bind(("127.0.0.1", 0)).await.expect("listener");
        let address = listener.local_addr().expect("address");
        let serving = Serving {
            workshop: workshop(directory.path()),
            token: "secret".to_owned(),
        };
        tokio::spawn(desktop_shell::serve_mcp_on(listener, router(serving)));
        let client = reqwest::Client::new();
        let url = format!("http://{address}/mcp");
        let ask = |bearer: &str| {
            client
                .post(&url)
                .bearer_auth(bearer)
                .header("accept", "application/json, text/event-stream")
                .header("content-type", "application/json")
                .body(INITIALIZE)
                .send()
        };
        assert_eq!(ask("wrong").await.expect("refused").status(), 401);
        let answer = ask("secret").await.expect("answered");
        assert_eq!(answer.status(), 200);
        assert!(answer.text().await.expect("body").contains("yogoto"));
    }

    #[test]
    fn songs_are_found_by_title_or_artist() {
        let directory = tempfile::tempdir().expect("directory");
        let workshop = workshop(directory.path());
        let first = workshop
            .library
            .create("Night Drive", "Alpha")
            .expect("first");
        workshop.library.save(&first).expect("saved");
        let second = workshop.library.create("Morning", "Beta").expect("second");
        workshop.library.save(&second).expect("saved");
        let titles = |query| {
            found(&workshop, query)
                .expect("found")
                .songs
                .into_iter()
                .map(|song| song.title)
                .collect::<Vec<_>>()
        };
        assert_eq!(titles(Some("night")), ["Night Drive"]);
        assert_eq!(titles(Some("BETA")), ["Morning"]);
        assert_eq!(titles(None).len(), 2);
    }

    fn job(kind: JobKind, state: JobState, song: &str, message: &str) -> Job {
        Job {
            id: "job".to_owned(),
            kind,
            label: String::new(),
            song_id: Some(song.to_owned()),
            state,
            progress: 0.5,
            message: message.to_owned(),
            started_at: 0,
        }
    }

    #[test]
    fn only_the_newest_job_of_each_kind_is_pending() {
        let jobs = vec![
            job(JobKind::Separate, JobState::Done, "a", ""),
            job(JobKind::Analyze, JobState::Failed, "a", "no beats"),
            job(JobKind::Separate, JobState::Failed, "a", "old failure"),
            job(JobKind::Separate, JobState::Running, "b", "separating"),
        ];
        let pending = pending_jobs(jobs, "a");
        assert_eq!(pending.len(), 1);
        assert_eq!(pending[0].failure.as_deref(), Some("no beats"));
    }

    #[test]
    fn the_model_is_limited_to_the_installed_ones() {
        let schema = schemars::schema_for!(ReprocessInput);
        let model = &schema.as_value()["properties"]["model"];
        assert_eq!(model["enum"][0], "bs-roformer-sw");
        assert!(model["description"].is_string());
        assert_eq!(schema.as_value()["required"], serde_json::json!(["id"]));
    }
}
