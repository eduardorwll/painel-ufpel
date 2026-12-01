use serde::{Deserialize, Serialize};
use tauri::Manager;

/// Nó do grafo empacotado (graphify).
#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GraphNode {
    pub id: String,
    pub label: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub community: Option<i64>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub kind: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source_file: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GraphEdge {
    pub from: String,
    pub to: String,
    pub rel: String,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GraphStatus {
    pub available: bool,
    pub nodes: usize,
    pub edges: usize,
    pub communities: usize,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub built_at_commit: Option<String>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GraphQueryResult {
    pub nodes: Vec<GraphNode>,
    pub edges: Vec<GraphEdge>,
}

#[derive(Debug, Clone, Default)]
pub struct GraphContext {
    pub nodes: Vec<GraphNode>,
    pub edges: Vec<GraphEdge>,
    pub built_at_commit: Option<String>,
}

#[derive(Deserialize)]
struct RawNode {
    id: String,
    label: Option<String>,
    community: Option<i64>,
    file_type: Option<String>,
    source_file: Option<String>,
}

#[derive(Deserialize)]
struct RawLink {
    source: String,
    target: String,
    relation: Option<String>,
}

#[derive(Deserialize)]
struct RawGraph {
    #[serde(default)]
    nodes: Vec<RawNode>,
    #[serde(default)]
    links: Vec<RawLink>,
    built_at_commit: Option<String>,
}

impl GraphContext {
    /// Interpreta o `graph.json` do graphify.
    pub fn from_json(s: &str) -> Result<Self, String> {
        let raw: RawGraph = serde_json::from_str(s).map_err(|e| e.to_string())?;
        let nodes = raw
            .nodes
            .into_iter()
            .map(|n| GraphNode {
                id: n.id,
                label: n.label.unwrap_or_default(),
                community: n.community,
                kind: n.file_type,
                source_file: n.source_file,
            })
            .collect();
        let edges = raw
            .links
            .into_iter()
            .map(|l| GraphEdge {
                from: l.source,
                to: l.target,
                rel: l.relation.unwrap_or_else(|| "related".to_string()),
            })
            .collect();
        Ok(Self {
            nodes,
            edges,
            built_at_commit: raw.built_at_commit,
        })
    }

    pub fn status(&self) -> GraphStatus {
        let mut comms: Vec<i64> = self.nodes.iter().filter_map(|n| n.community).collect();
        comms.sort_unstable();
        comms.dedup();
        GraphStatus {
            available: !self.nodes.is_empty(),
            nodes: self.nodes.len(),
            edges: self.edges.len(),
            communities: comms.len(),
            built_at_commit: self.built_at_commit.clone(),
        }
    }

    /// Busca por label/id (case-insensitive) e devolve os nós + arestas incidentes (1 hop).
    pub fn query(&self, term: &str, limit: usize) -> GraphQueryResult {
        let q = term.trim().to_lowercase();
        if q.is_empty() || limit == 0 {
            return GraphQueryResult::default();
        }
        let mut nodes: Vec<GraphNode> = self
            .nodes
            .iter()
            .filter(|n| n.label.to_lowercase().contains(&q) || n.id.to_lowercase().contains(&q))
            .cloned()
            .collect();
        nodes.sort_by_key(|n| n.label.len());
        nodes.truncate(limit);

        let ids: std::collections::HashSet<&str> = nodes.iter().map(|n| n.id.as_str()).collect();
        let edges: Vec<GraphEdge> = self
            .edges
            .iter()
            .filter(|e| ids.contains(e.from.as_str()) || ids.contains(e.to.as_str()))
            .cloned()
            .collect();

        GraphQueryResult { nodes, edges }
    }

    /// Contexto textual para enriquecer o prompt do chat (nós + arestas).
    pub fn context_for(&self, term: &str, limit: usize) -> String {
        let r = self.query(term, limit);
        if r.nodes.is_empty() {
            return String::new();
        }
        let label = |id: &str| -> String {
            self.nodes
                .iter()
                .find(|n| n.id == id)
                .map(|n| n.label.clone())
                .unwrap_or_else(|| id.to_string())
        };
        let mut lines: Vec<String> = r
            .nodes
            .iter()
            .map(|n| format!("- {}", n.label))
            .collect();
        for e in r.edges.iter().take(12) {
            lines.push(format!("- {} --{}--> {}", label(&e.from), e.rel, label(&e.to)));
        }
        lines.join("\n")
    }
}

/// Carrega o grafo empacotado (recurso) ou, em dev, do diretório do crate.
pub fn load(app: Option<&tauri::AppHandle>) -> Option<GraphContext> {
    if let Some(app) = app {
        use tauri::path::BaseDirectory;
        if let Ok(p) = app.path().resolve("assets/graph.json", BaseDirectory::Resource) {
            if let Ok(json) = std::fs::read_to_string(&p) {
                if let Ok(g) = GraphContext::from_json(&json) {
                    return Some(g);
                }
            }
        }
    }
    let dev = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("assets/graph.json");
    let json = std::fs::read_to_string(dev).ok()?;
    GraphContext::from_json(&json).ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    const SMALL: &str = r#"{
        "nodes": [
            {"id": "sidebar", "label": "Sidebar", "community": 1, "file_type": "code", "source_file": "Sidebar.tsx"},
            {"id": "props", "label": "Props", "community": 1, "file_type": "code"},
            {"id": "grade", "label": "Grade", "community": 2, "file_type": "code"}
        ],
        "links": [
            {"source": "sidebar", "target": "props", "relation": "contains"},
            {"source": "sidebar", "target": "grade", "relation": "uses"}
        ],
        "built_at_commit": "abc123"
    }"#;

    #[test]
    fn parses_and_reports_status() {
        let g = GraphContext::from_json(SMALL).unwrap();
        let s = g.status();
        assert!(s.available);
        assert_eq!(s.nodes, 3);
        assert_eq!(s.edges, 2);
        assert_eq!(s.communities, 2);
        assert_eq!(s.built_at_commit.as_deref(), Some("abc123"));
    }

    #[test]
    fn query_returns_nodes_and_one_hop_edges() {
        let g = GraphContext::from_json(SMALL).unwrap();
        let r = g.query("sidebar", 5);
        assert_eq!(r.nodes.len(), 1);
        assert_eq!(r.nodes[0].label, "Sidebar");
        assert_eq!(r.edges.len(), 2);
    }

    #[test]
    fn context_for_includes_relations() {
        let g = GraphContext::from_json(SMALL).unwrap();
        let ctx = g.context_for("sidebar", 5);
        assert!(ctx.contains("Sidebar"));
        assert!(ctx.contains("contains"));
        assert!(ctx.contains("Props"));
    }

    #[test]
    fn loads_asset_when_script_was_run() {
        let p = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("assets/graph.json");
        if p.exists() {
            let g = load(None).expect("json válido");
            let s = g.status();
            if s.nodes == 0 {
                // Placeholder versionado no repo; o grafo real vem de scripts/empacotar-grafo.sh.
                println!("placeholder vazio (esperado no repositório)");
            } else {
                println!("grafo: {} nós, {} arestas, {} comunidades", s.nodes, s.edges, s.communities);
                assert!(g.context_for("sidebar", 5).len() > 0);
            }
        }
    }

    #[test]
    fn empty_term_or_missing_graph_yields_empty() {
        let g = GraphContext::from_json(SMALL).unwrap();
        assert!(g.query("", 5).nodes.is_empty());
        let empty = GraphContext::default();
        assert!(!empty.status().available);
        assert!(empty.context_for("x", 5).is_empty());
    }
}
