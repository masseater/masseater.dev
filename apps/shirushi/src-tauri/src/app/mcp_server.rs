use std::sync::Arc;

use axum::Router;
use media_notes::Store;
use media_notes::answer;
use media_notes::media_of;
use media_notes::{Failure, Outcome};
use media_notes::{Media, Site, Source};
use media_notes::{link_at, page_of, range, source_of};
use rmcp::handler::server::router::tool::ToolRouter;
use rmcp::handler::server::tool::schema_for_output;
use rmcp::handler::server::wrapper::Parameters;
use rmcp::model::{CallToolResult, ContentBlock, Implementation, ServerCapabilities, ServerConfig};
use rmcp::{ErrorData, ServerHandler, tool, tool_handler, tool_router};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};

use crate::entities::still::Stills;
use crate::entities::taste::{Taste, forecasts, paired, predicted, stated};
use crate::shared::protocol::{
    Aspect, Choice, Clip, Forecast, Judgement, Mark, Pair, PairInput, PredictionInput, Statement,
    StatementInput, Verb, Verdict,
};

pub const PORT: u16 = 47_230;
const NOT_MEDIA: &str = "that is not a YouTube, Niconico or SoundCloud link that can be opened";
const NO_STILL: &str =
    "this mark has no still; view_still works only for marks whose still is true";
const NEEDS_ONE: &str = "give exactly one of pair, statement or prediction";
const JPEG: &str = "image/jpeg";

pub type Changed = Arc<dyn Fn() + Send + Sync>;

#[derive(Clone)]
pub struct Serving {
    pub store: Store,
    pub taste: Taste,
    pub stills: Stills,
    pub client: reqwest::Client,
    pub sites: &'static [Site],
    pub token: String,
    pub changed: Changed,
}

#[derive(Deserialize, JsonSchema)]
struct ReadInput {
    #[schemars(
        description = "A YouTube, Niconico or SoundCloud link. Only that song or video is returned."
    )]
    link: Option<String>,
    #[schemars(description = "True keeps liked marks and predictions, false keeps disliked ones.")]
    like: Option<bool>,
    #[schemars(description = "Keeps only the marks that name this aspect.")]
    aspect: Option<Aspect>,
    #[schemars(
        description = "True also returns statements the owner judged wrong. They are left out by default."
    )]
    include_wrong: Option<bool>,
}

#[derive(Serialize, JsonSchema)]
struct Brief {
    id: String,
    #[schemars(description = "True when view_still can show a still of the range.")]
    still: bool,
    verb: Verb,
    title: String,
    artist: String,
    page: String,
    range: String,
    #[schemars(description = "Plays from the start of the range. Empty for files on the PC.")]
    link: String,
    from: f64,
    to: f64,
    aspects: Vec<Aspect>,
    words: String,
}

fn brief_of(mark: Mark, still: bool) -> Brief {
    let source = &mark.song.source;
    Brief {
        still,
        verb: mark.verb,
        page: page_of(source).unwrap_or_default(),
        link: link_at(source, mark.from).unwrap_or_default(),
        range: range(mark.from, mark.to),
        title: mark.song.title,
        artist: mark.song.artist,
        from: mark.from,
        to: mark.to,
        aspects: mark.aspects,
        words: mark.words,
        id: mark.id,
    }
}

const fn verb_of(like: bool) -> Verb {
    if like { Verb::Like } else { Verb::Dislike }
}

fn matches(input: &ReadInput, mark: &Mark) -> bool {
    input.like.is_none_or(|like| verb_of(like) == mark.verb)
        && input
            .aspect
            .is_none_or(|aspect| mark.aspects.contains(&aspect))
}

fn listed(store: &Store, stills: &Stills, input: &ReadInput) -> Outcome<Vec<Brief>> {
    let source = input.link.as_deref().and_then(source_of);
    store
        .list::<Mark>(source.as_ref())?
        .into_iter()
        .filter(|mark| matches(input, mark))
        .map(|mark| {
            let still = stills.get(&mark.id)?.is_some();
            Ok(brief_of(mark, still))
        })
        .collect()
}

#[derive(Deserialize, JsonSchema)]
struct StillRequest {
    #[schemars(description = "The id of a mark whose still is true in read_taste.")]
    id: String,
}

fn still_of(stills: &Stills, id: &str) -> CallToolResult {
    match stills.get(id) {
        Ok(Some(jpeg)) => CallToolResult::success(vec![ContentBlock::image(jpeg, JPEG)]),
        Ok(None) => CallToolResult::error(vec![ContentBlock::text(NO_STILL)]),
        Err(failure) => CallToolResult::error(vec![ContentBlock::text(failure.message)]),
    }
}

#[derive(Deserialize, JsonSchema)]
struct ClipInput {
    #[schemars(description = "A YouTube, Niconico or SoundCloud link.")]
    link: String,
    #[schemars(description = "Start of the range in seconds.")]
    from: f64,
    #[schemars(description = "End of the range in seconds.")]
    to: f64,
}

#[derive(Deserialize, JsonSchema)]
struct PairRequest {
    first: ClipInput,
    second: ClipInput,
}

#[derive(Deserialize, JsonSchema)]
struct StatementRequest {
    #[schemars(
        description = "One sentence guess about the owner's taste, concrete enough to use when making a work."
    )]
    words: String,
    #[schemars(description = "The links or range descriptions of the marks that support it.")]
    evidence: Vec<String>,
}

#[derive(Deserialize, JsonSchema)]
struct PredictionRequest {
    #[schemars(description = "A song or video link the owner has not seen yet.")]
    link: String,
    #[schemars(description = "Start of the range in seconds.")]
    from: f64,
    #[schemars(description = "End of the range in seconds.")]
    to: f64,
    #[schemars(description = "Whether you expect the owner to like or dislike the range.")]
    verb: Verb,
}

#[derive(Deserialize, JsonSchema)]
struct TestInput {
    #[schemars(
        description = "Asks the owner to choose between two ranges. Pick two that are alike but differ in one respect."
    )]
    pair: Option<PairRequest>,
    #[schemars(
        description = "Writes a guess about the owner's taste for the owner to judge right or wrong."
    )]
    statement: Option<StatementRequest>,
    #[schemars(
        description = "Records where you expect the owner to put a like or dislike on something unseen."
    )]
    prediction: Option<PredictionRequest>,
}

#[derive(Serialize, JsonSchema)]
struct ClipBrief {
    title: String,
    artist: String,
    range: String,
    link: String,
}

fn clip_brief(clip: Clip) -> ClipBrief {
    ClipBrief {
        range: range(clip.from, clip.to),
        link: link_at(&clip.media.source, clip.from).unwrap_or_default(),
        title: clip.media.title,
        artist: clip.media.artist,
    }
}

#[derive(Serialize, JsonSchema)]
struct PairBrief {
    id: String,
    first: ClipBrief,
    second: ClipBrief,
    #[schemars(description = "The owner's answer. Absent until the owner answers.")]
    choice: Option<Choice>,
}

fn pair_brief(pair: Pair) -> PairBrief {
    PairBrief {
        id: pair.id,
        first: clip_brief(pair.first),
        second: clip_brief(pair.second),
        choice: pair.choice,
    }
}

#[derive(Serialize, JsonSchema)]
struct StatementBrief {
    id: String,
    words: String,
    evidence: Vec<String>,
    #[schemars(description = "The owner's judgement. Absent until the owner judges it.")]
    judgement: Option<Judgement>,
}

fn statement_brief(statement: Statement) -> StatementBrief {
    StatementBrief {
        id: statement.id,
        words: statement.words,
        evidence: statement.evidence,
        judgement: statement.judgement,
    }
}

#[derive(Serialize, JsonSchema)]
struct ForecastBrief {
    id: String,
    clip: ClipBrief,
    verb: Verb,
    #[schemars(
        description = "hit when the same range got the same mark, miss when the song got marks that differ, open while it has none."
    )]
    verdict: Verdict,
}

fn forecast_brief(forecast: Forecast) -> ForecastBrief {
    let prediction = forecast.prediction;
    ForecastBrief {
        id: prediction.id,
        verb: prediction.verb,
        verdict: forecast.verdict,
        clip: clip_brief(Clip {
            media: prediction.media,
            from: prediction.from,
            to: prediction.to,
        }),
    }
}

#[derive(Serialize, JsonSchema)]
struct TasteOutput {
    #[schemars(description = "The owner's marks, newest first.")]
    marks: Vec<Brief>,
    #[schemars(description = "The choices you asked for and the owner's answers.")]
    pairs: Vec<PairBrief>,
    #[schemars(description = "Your statements and the owner's judgements.")]
    statements: Vec<StatementBrief>,
    #[schemars(description = "Your predictions and whether they came true.")]
    predictions: Vec<ForecastBrief>,
}

#[derive(Serialize, JsonSchema)]
struct TestedOutput {
    pair: Option<PairBrief>,
    statement: Option<StatementBrief>,
    prediction: Option<ForecastBrief>,
}

fn has_source(pair: &Pair, source: &Source) -> bool {
    pair.first.media.source == *source || pair.second.media.source == *source
}

fn pairs_of(taste: &Taste, source: Option<&Source>) -> Outcome<Vec<PairBrief>> {
    Ok(taste
        .pairs
        .list::<Pair>(None)?
        .into_iter()
        .filter(|pair| source.is_none_or(|source| has_source(pair, source)))
        .map(pair_brief)
        .collect())
}

fn statements_of(taste: &Taste, include_wrong: bool) -> Outcome<Vec<StatementBrief>> {
    Ok(taste
        .statements
        .list::<Statement>(None)?
        .into_iter()
        .filter(|statement| include_wrong || statement.judgement != Some(Judgement::Wrong))
        .map(statement_brief)
        .collect())
}

fn predictions_of(taste: &Taste, store: &Store, input: &ReadInput) -> Outcome<Vec<ForecastBrief>> {
    let marks = store.list::<Mark>(None)?;
    let source = input.link.as_deref().and_then(source_of);
    Ok(forecasts(taste, &marks, source.as_ref())?
        .into_iter()
        .filter(|forecast| {
            input
                .like
                .is_none_or(|like| verb_of(like) == forecast.prediction.verb)
        })
        .map(forecast_brief)
        .collect())
}

fn read_taste(serving: &Serving, input: &ReadInput) -> Outcome<TasteOutput> {
    let source = input.link.as_deref().and_then(source_of);
    Ok(TasteOutput {
        marks: listed(&serving.store, &serving.stills, input)?,
        pairs: pairs_of(&serving.taste, source.as_ref())?,
        statements: statements_of(&serving.taste, input.include_wrong.unwrap_or(false))?,
        predictions: predictions_of(&serving.taste, &serving.store, input)?,
    })
}

#[derive(Clone)]
struct Tools {
    serving: Serving,
    tool_router: ToolRouter<Self>,
}

impl Tools {
    async fn media(&self, link: &str) -> Outcome<Media> {
        let source = source_of(link)
            .filter(|source| self.serving.sites.contains(&source.site))
            .ok_or_else(|| Failure::new(NOT_MEDIA))?;
        Ok(media_of(&self.serving.client, source).await)
    }

    async fn clip(&self, input: ClipInput) -> Outcome<Clip> {
        Ok(Clip {
            media: self.media(&input.link).await?,
            from: input.from,
            to: input.to,
        })
    }

    async fn pair(&self, request: PairRequest) -> Outcome<PairBrief> {
        let input = PairInput {
            first: self.clip(request.first).await?,
            second: self.clip(request.second).await?,
        };
        paired(&self.serving.taste, input).map(pair_brief)
    }

    async fn prediction(&self, request: PredictionRequest) -> Outcome<ForecastBrief> {
        let input = PredictionInput {
            media: self.media(&request.link).await?,
            from: request.from,
            to: request.to,
            verb: request.verb,
        };
        predicted(&self.serving.taste, input).map(|prediction| {
            forecast_brief(Forecast {
                prediction,
                verdict: Verdict::Open,
            })
        })
    }

    fn statement(&self, request: StatementRequest) -> Outcome<StatementBrief> {
        stated(
            &self.serving.taste,
            StatementInput {
                words: request.words,
                evidence: request.evidence,
            },
        )
        .map(statement_brief)
    }

    async fn test(&self, input: TestInput) -> Outcome<TestedOutput> {
        let mut tested = TestedOutput {
            pair: None,
            statement: None,
            prediction: None,
        };
        match (input.pair, input.statement, input.prediction) {
            (Some(pair), None, None) => tested.pair = Some(self.pair(pair).await?),
            (None, Some(statement), None) => tested.statement = Some(self.statement(statement)?),
            (None, None, Some(prediction)) => {
                tested.prediction = Some(self.prediction(prediction).await?);
            }
            _ => return Err(Failure::new(NEEDS_ONE)),
        }
        (self.serving.changed)();
        Ok(tested)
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
        description = "Reads the owner's marks on songs and videos together with your pairs, statements and predictions and the owner's answers to them.",
        annotations(read_only_hint = true),
        output_schema = schema_for_output::<TasteOutput>()
    )]
    async fn read_taste(
        &self,
        Parameters(input): Parameters<ReadInput>,
    ) -> Result<CallToolResult, ErrorData> {
        Ok(answer(read_taste(&self.serving, &input)))
    }

    #[tool(
        description = "Tests a guess about the owner's taste with a pair to choose from, a statement to judge or a prediction to check.",
        output_schema = schema_for_output::<TestedOutput>()
    )]
    async fn test_taste(
        &self,
        Parameters(input): Parameters<TestInput>,
    ) -> Result<CallToolResult, ErrorData> {
        Ok(answer(self.test(input).await))
    }

    #[tool(
        description = "Returns the still image from the middle of a marked range of a video file on the PC.",
        annotations(read_only_hint = true)
    )]
    async fn view_still(
        &self,
        Parameters(request): Parameters<StillRequest>,
    ) -> Result<CallToolResult, ErrorData> {
        Ok(still_of(&self.serving.stills, &request.id))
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
            .with_server_info(Implementation::new("shirushi", env!("CARGO_PKG_VERSION")))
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
    use media_notes::Store;
    use media_notes::{Media, Site, Source};
    use tokio::net::TcpListener;

    use std::sync::Arc;

    use super::{ReadInput, Serving, listed, router, statements_of};
    use crate::entities::mark::{TABLE, saved};
    use crate::entities::still::Stills;
    use crate::entities::taste::{Taste, judged, stated};
    use crate::shared::protocol::{Aspect, Judgement, MarkInput, StatementInput, Verb};

    const INITIALIZE: &str = r#"{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"test","version":"0"}}}"#;

    fn input(id: &str, verb: Verb) -> MarkInput {
        MarkInput {
            song: Media {
                source: Source {
                    site: Site::Youtube,
                    id: id.to_owned(),
                },
                title: "曲".to_owned(),
                artist: "作者".to_owned(),
            },
            from: 61.5,
            to: 75.0,
            verb,
            aspects: vec![Aspect::Bass, Aspect::Chords],
            words: "ベースが跳ねる".to_owned(),
        }
    }

    #[tokio::test]
    async fn answers_only_with_the_token() {
        let listener = TcpListener::bind(("127.0.0.1", 0)).await.expect("listener");
        let address = listener.local_addr().expect("address");
        let serving = Serving {
            store: Store::in_memory(TABLE).expect("store"),
            taste: Taste::in_memory().expect("taste"),
            stills: Stills::in_memory().expect("stills"),
            client: reqwest::Client::new(),
            sites: &[Site::Youtube],
            token: "secret".to_owned(),
            changed: Arc::new(|| {}),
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
        assert!(answer.text().await.expect("body").contains("shirushi"));
    }

    #[test]
    fn narrows_marks_by_song_verb_and_aspect() {
        let store = Store::in_memory(TABLE).expect("store");
        let stills = Stills::in_memory().expect("stills");
        saved(&store, input("aaaaaaaaaaa", Verb::Like)).expect("liked");
        saved(&store, input("aaaaaaaaaaa", Verb::Dislike)).expect("disliked");
        saved(&store, input("bbbbbbbbbbb", Verb::Like)).expect("other");
        let song = ReadInput {
            link: Some("https://youtu.be/aaaaaaaaaaa".to_owned()),
            like: Some(true),
            aspect: Some(Aspect::Bass),
            include_wrong: None,
        };
        let briefs = listed(&store, &stills, &song).expect("briefs");
        assert_eq!(briefs.len(), 1);
        assert_eq!(briefs[0].range, "1:01–1:15");
        assert_eq!(briefs[0].link, "https://youtu.be/aaaaaaaaaaa?t=61");
        let melody = ReadInput {
            link: None,
            like: None,
            aspect: Some(Aspect::Melody),
            include_wrong: None,
        };
        assert!(listed(&store, &stills, &melody).expect("none").is_empty());
    }

    #[test]
    fn statements_judged_wrong_are_left_out_unless_asked_for() {
        let taste = Taste::in_memory().expect("taste");
        let ids: Vec<String> = ["right", "wrong", "open"]
            .into_iter()
            .map(|words| {
                stated(
                    &taste,
                    StatementInput {
                        words: words.to_owned(),
                        evidence: vec![],
                    },
                )
                .expect("stated")
                .id
            })
            .collect();
        judged(&taste, &ids[0], Judgement::Right).expect("right");
        judged(&taste, &ids[1], Judgement::Wrong).expect("wrong");
        let words = |include| {
            let mut words: Vec<String> = statements_of(&taste, include)
                .expect("statements")
                .into_iter()
                .map(|statement| statement.words)
                .collect();
            words.sort();
            words
        };
        assert_eq!(words(false), ["open", "right"]);
        assert_eq!(words(true), ["open", "right", "wrong"]);
    }
}
