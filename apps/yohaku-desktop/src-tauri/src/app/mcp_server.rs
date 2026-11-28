use axum::Router;
use axum::extract::{RawQuery, State};
use axum::http::request::Parts;
use axum::http::{HeaderMap, StatusCode, header};
use axum::response::{IntoResponse, Response};
use axum::routing::get;
use rmcp::handler::server::router::tool::ToolRouter;
use rmcp::handler::server::tool::{Extension, schema_for_output};
use rmcp::handler::server::wrapper::Parameters;
use rmcp::model::{CallToolResult, ContentBlock, Implementation, ServerCapabilities, ServerConfig};
use rmcp::{ErrorData, ServerHandler, tool, tool_handler, tool_router};
use schemars::JsonSchema;
use serde::{Deserialize, Serialize};

use crate::entities::manuscripts;
use crate::entities::sources::{self, KnownFact, NewSource, Recorded};
use crate::features::sync_vault::{CALLBACK_PATH, Syncer};
use crate::shared::db::Store;
use crate::shared::lib::Outcome;
use crate::shared::protocol::{Fact, Manuscript, Paragraph, SourceOrigin};

pub const PORT: u16 = 47_210;
const UNKNOWN_CLIENT: &str = "MCP";
const SIGNED_IN: &str = "同期をつなぎました。このタブを閉じてください。";
const NOT_SIGNED_IN: &str = "同期をつなげませんでした。余白に戻ってもう一度つないでください。";

#[derive(Deserialize, JsonSchema)]
struct ReadInput {
    #[schemars(description = "The manuscript id that list_manuscripts returned.")]
    id: String,
}

#[derive(Deserialize, JsonSchema)]
struct AddInput {
    #[schemars(description = "A short name for the material, such as an encyclopedia page title.")]
    label: String,
    #[schemars(
        description = "Facts taken from the material. when is the point in the story, or null when unknown."
    )]
    facts: Vec<Fact>,
}

#[derive(Serialize, JsonSchema)]
struct ManuscriptsOutput {
    #[schemars(
        description = "title.by is writer when the writer named it and ai for a provisional title."
    )]
    manuscripts: Vec<Manuscript>,
}

#[derive(Serialize, JsonSchema)]
struct ParagraphsOutput {
    #[schemars(description = "Body text, notes and ideas, mixed, in order.")]
    paragraphs: Vec<Paragraph>,
}

#[derive(Serialize, JsonSchema)]
struct FactsOutput {
    facts: Vec<KnownFact>,
}

#[derive(Clone)]
struct Tools {
    store: Store,
    tool_router: ToolRouter<Self>,
}

fn answer<T: Serialize>(outcome: Outcome<T>) -> CallToolResult {
    match outcome.and_then(|value| Ok(serde_json::to_value(&value)?)) {
        Ok(value) if value.is_object() => CallToolResult::structured(value),
        Ok(value) => CallToolResult::success(vec![ContentBlock::text(value.to_string())]),
        Err(failure) => CallToolResult::error(vec![ContentBlock::text(failure.message)]),
    }
}

fn client_of(headers: &HeaderMap) -> String {
    let agent = headers
        .get(header::USER_AGENT)
        .and_then(|value| value.to_str().ok())
        .unwrap_or_default();
    if agent.to_lowercase().contains("claude-code") {
        return "Claude Code".to_owned();
    }
    agent
        .split(['/', ' '])
        .find(|product| !product.is_empty())
        .unwrap_or(UNKNOWN_CLIENT)
        .to_owned()
}

#[tool_router]
impl Tools {
    fn new(store: Store) -> Self {
        Self {
            store,
            tool_router: Self::tool_router(),
        }
    }

    #[tool(
        description = "Lists the writer's manuscripts.",
        annotations(read_only_hint = true),
        output_schema = schema_for_output::<ManuscriptsOutput>()
    )]
    async fn list_manuscripts(&self) -> Result<CallToolResult, ErrorData> {
        Ok(answer(self.store.with(|connection| {
            manuscripts::list(connection).map(|manuscripts| ManuscriptsOutput { manuscripts })
        })))
    }

    #[tool(
        description = "Reads the paragraphs of one manuscript in order.",
        annotations(read_only_hint = true),
        output_schema = schema_for_output::<ParagraphsOutput>()
    )]
    async fn read_manuscript(
        &self,
        Parameters(ReadInput { id }): Parameters<ReadInput>,
    ) -> Result<CallToolResult, ErrorData> {
        Ok(answer(self.store.with(|connection| {
            manuscripts::paragraphs(connection, &id)
                .map(|paragraphs| ParagraphsOutput { paragraphs })
        })))
    }

    #[tool(
        description = "Lists the characters, speech styles, events, knowledge and settings the editor already holds about the work.",
        annotations(read_only_hint = true),
        output_schema = schema_for_output::<FactsOutput>()
    )]
    async fn list_facts(&self) -> Result<CallToolResult, ErrorData> {
        Ok(answer(self.store.with(|connection| {
            sources::facts(connection).map(|facts| FactsOutput { facts })
        })))
    }

    #[tool(
        description = "Adds facts taken from source material to the editor's understanding of the work, skipping the ones it already holds.",
        annotations(read_only_hint = false, destructive_hint = false),
        output_schema = schema_for_output::<Recorded>()
    )]
    async fn add_source(
        &self,
        Parameters(AddInput { label, facts }): Parameters<AddInput>,
        Extension(parts): Extension<Parts>,
    ) -> Result<CallToolResult, ErrorData> {
        let client = client_of(&parts.headers);
        let source = NewSource {
            label: &label,
            origin: SourceOrigin::Mcp,
            client: &client,
            manuscript_id: None,
            facts: &facts,
        };
        Ok(answer(
            self.store
                .with(|connection| sources::add_new(connection, &source)),
        ))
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
            .with_server_info(Implementation::new("yohaku", env!("CARGO_PKG_VERSION")))
    }
}

async fn signed_in(State(syncer): State<Syncer>, RawQuery(query): RawQuery) -> Response {
    let callback = format!(
        "http://{}:{PORT}{CALLBACK_PATH}?{}",
        desktop_shell::HOST,
        query.unwrap_or_default()
    );
    match syncer.callback(&callback).await {
        Ok(()) => SIGNED_IN.into_response(),
        Err(failure) => {
            log::warn!("sync sign-in failed: {failure}");
            (StatusCode::BAD_REQUEST, NOT_SIGNED_IN).into_response()
        }
    }
}

fn router(store: Store, syncer: Syncer, token: String) -> Router {
    Router::new()
        .route(CALLBACK_PATH, get(signed_in).with_state(syncer))
        .merge(desktop_shell::mcp_router(token, move || {
            Tools::new(store.clone())
        }))
}

pub async fn serve(store: Store, syncer: Syncer, token: String) -> Outcome<()> {
    desktop_shell::serve_mcp(PORT, router(store, syncer, token)).await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use axum::http::{HeaderMap, HeaderValue, header};

    use super::client_of;

    #[test]
    fn names_the_client_from_its_user_agent() {
        let mut headers = HeaderMap::new();
        headers.insert(
            header::USER_AGENT,
            HeaderValue::from_static("claude-code/2.1.323"),
        );
        assert_eq!(client_of(&headers), "Claude Code");
        headers.insert(
            header::USER_AGENT,
            HeaderValue::from_static("Cursor/1.0 (macOS)"),
        );
        assert_eq!(client_of(&headers), "Cursor");
    }
}
