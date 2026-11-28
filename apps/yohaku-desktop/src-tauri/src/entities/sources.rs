use std::collections::HashSet;

use rusqlite::{Connection, Transaction, params};
use schemars::JsonSchema;
use serde::Serialize;

use crate::shared::protocol::{Fact, FactKind, Source, SourceOrigin};

use crate::shared::db::{fresh_id, now};

pub struct NewSource<'a> {
    pub label: &'a str,
    pub origin: SourceOrigin,
    pub client: &'a str,
    pub manuscript_id: Option<&'a str>,
    pub facts: &'a [Fact],
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct KnownFact {
    pub kind: String,
    pub subject: String,
    pub body: String,
    pub at: Option<String>,
    pub label: String,
}

pub fn list(connection: &Connection) -> rusqlite::Result<Vec<Source>> {
    connection
        .prepare_cached(
            "select s.id, s.label, s.origin, s.client, s.created_at,
              (select count(*) from facts f where f.source_id = s.id) as facts
              from sources s order by s.created_at desc",
        )?
        .query_map([], |row| {
            let origin: String = row.get(2)?;
            Ok(Source {
                id: row.get(0)?,
                label: row.get(1)?,
                origin: SourceOrigin::parse(&origin).unwrap_or(SourceOrigin::Agent),
                client: row.get(3)?,
                created_at: row.get(4)?,
                facts: row.get(5)?,
            })
        })?
        .collect()
}

pub fn facts(connection: &Connection) -> rusqlite::Result<Vec<KnownFact>> {
    connection
        .prepare_cached(
            "select f.kind, f.subject, f.body, f.at, s.label
              from facts f join sources s on s.id = f.source_id order by s.created_at, f.id",
        )?
        .query_map([], |row| {
            Ok(KnownFact {
                kind: row.get(0)?,
                subject: row.get(1)?,
                body: row.get(2)?,
                at: row.get(3)?,
                label: row.get(4)?,
            })
        })?
        .collect()
}

pub fn insert_facts(
    connection: &Connection,
    source_id: &str,
    facts: &[Fact],
) -> rusqlite::Result<()> {
    let mut insert = connection.prepare_cached(
        "insert into facts (source_id, kind, subject, body, at) values (?1, ?2, ?3, ?4, ?5)",
    )?;
    for fact in facts {
        insert.execute(params![
            source_id,
            fact.kind.as_str(),
            fact.subject,
            fact.body,
            fact.when
        ])?;
    }
    Ok(())
}

fn insert(transaction: &Transaction<'_>, source: &NewSource<'_>) -> rusqlite::Result<Source> {
    let id = fresh_id();
    let at = now();
    transaction.execute(
        "insert into sources (id, manuscript_id, label, origin, client, created_at)
          values (?1, ?2, ?3, ?4, ?5, ?6)",
        params![
            id,
            source.manuscript_id,
            source.label,
            source.origin.as_str(),
            source.client,
            at
        ],
    )?;
    insert_facts(transaction, &id, source.facts)?;
    Ok(Source {
        id,
        label: source.label.to_owned(),
        origin: source.origin,
        client: source.client.to_owned(),
        facts: u32::try_from(source.facts.len()).unwrap_or(u32::MAX),
        created_at: at,
    })
}

pub fn add(connection: &mut Connection, source: &NewSource<'_>) -> rusqlite::Result<Source> {
    let transaction = connection.transaction()?;
    let added = insert(&transaction, source)?;
    transaction.commit()?;
    Ok(added)
}

type FactKey = (String, String, String);

fn key_of(kind: &str, subject: &str, body: &str) -> FactKey {
    (
        kind.to_owned(),
        subject.trim().to_owned(),
        body.trim().to_owned(),
    )
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "camelCase")]
pub struct Recorded {
    #[schemars(
        description = "The source that was recorded. Absent when every fact was already known."
    )]
    pub source: Option<Source>,
    #[schemars(description = "The facts that were new and are now stored.")]
    pub added: Vec<Fact>,
    #[schemars(description = "How many of the given facts the editor already held.")]
    pub already_known: u32,
}

pub fn add_new(connection: &mut Connection, source: &NewSource<'_>) -> rusqlite::Result<Recorded> {
    let mut seen: HashSet<FactKey> = facts(connection)?
        .iter()
        .map(|fact| key_of(&fact.kind, &fact.subject, &fact.body))
        .collect();
    let added: Vec<Fact> = source
        .facts
        .iter()
        .filter(|fact| seen.insert(key_of(fact.kind.as_str(), &fact.subject, &fact.body)))
        .cloned()
        .collect();
    let already_known = u32::try_from(source.facts.len() - added.len()).unwrap_or(u32::MAX);
    if added.is_empty() {
        return Ok(Recorded {
            source: None,
            added,
            already_known,
        });
    }
    let recorded = add(
        connection,
        &NewSource {
            label: source.label,
            origin: source.origin,
            client: source.client,
            manuscript_id: source.manuscript_id,
            facts: &added,
        },
    )?;
    Ok(Recorded {
        source: Some(recorded),
        added,
        already_known,
    })
}

pub fn replace_manuscript_source(
    connection: &mut Connection,
    source: &NewSource<'_>,
) -> rusqlite::Result<Source> {
    let transaction = connection.transaction()?;
    transaction.execute(
        "delete from sources where manuscript_id = ?1 and origin = ?2",
        params![source.manuscript_id, SourceOrigin::Manuscript.as_str()],
    )?;
    let added = insert(&transaction, source)?;
    transaction.commit()?;
    Ok(added)
}

pub fn revert(connection: &Connection, id: &str) -> rusqlite::Result<()> {
    connection.execute("delete from sources where id = ?1", params![id])?;
    Ok(())
}

pub fn facts_of(connection: &Connection, source_id: &str) -> rusqlite::Result<Vec<Fact>> {
    connection
        .prepare_cached(
            "select kind, subject, body, at from facts where source_id = ?1 order by id",
        )?
        .query_map(params![source_id], |row| {
            let kind: String = row.get(0)?;
            Ok(fact_of(&kind, row.get(1)?, row.get(2)?, row.get(3)?))
        })?
        .filter_map(Result::transpose)
        .collect()
}

pub fn fact_of(kind: &str, subject: String, body: String, when: Option<String>) -> Option<Fact> {
    Some(Fact {
        kind: FactKind::parse(kind)?,
        subject,
        body,
        when,
    })
}

#[cfg(test)]
mod tests {
    use super::{NewSource, add_new, facts};
    use crate::shared::db::Store;
    use crate::shared::protocol::{Fact, FactKind, SourceOrigin};

    fn fact(subject: &str, body: &str) -> Fact {
        Fact {
            kind: FactKind::Character,
            subject: subject.to_owned(),
            body: body.to_owned(),
            when: None,
        }
    }

    fn source<'a>(label: &'a str, facts: &'a [Fact]) -> NewSource<'a> {
        NewSource {
            label,
            origin: SourceOrigin::Mcp,
            client: "test",
            manuscript_id: None,
            facts,
        }
    }

    #[test]
    fn facts_the_editor_already_holds_are_not_added_again() {
        let store = Store::in_memory().expect("store");
        let first = [fact("ヤチヨ", "月の姫"), fact("ヤチヨ", "月の姫 ")];
        let added = store
            .with(|connection| add_new(connection, &source("一", &first)))
            .expect("first");
        assert_eq!((added.added.len(), added.already_known), (1, 1));
        let second = [fact("ヤチヨ", " 月の姫"), fact("彩葉", "高校生")];
        let added = store
            .with(|connection| add_new(connection, &source("二", &second)))
            .expect("second");
        assert_eq!(added.added, [fact("彩葉", "高校生")]);
        assert_eq!(added.already_known, 1);
        assert_eq!(added.source.expect("recorded").facts, 1);
        let repeat = store
            .with(|connection| add_new(connection, &source("三", &second)))
            .expect("repeat");
        assert!(repeat.source.is_none() && repeat.added.is_empty());
        assert_eq!(
            store
                .with(|connection| facts(connection))
                .expect("facts")
                .len(),
            2
        );
    }
}
