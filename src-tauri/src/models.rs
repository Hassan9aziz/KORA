use serde::{Deserialize, Serialize};

#[derive(Serialize)]
pub struct WorkspaceInfo {
    pub name: String,
    pub key: String,
}
#[derive(Serialize)]
pub struct Entry {
    pub name: String,
    pub path: String,
    pub kind: String,
}
#[derive(Serialize)]
pub struct FileSnapshot {
    pub text: String,
    pub version: String,
}
#[derive(Serialize, Deserialize, Clone)]
pub struct Revision {
    pub id: String,
    pub date: u64,
    pub kind: String,
}
