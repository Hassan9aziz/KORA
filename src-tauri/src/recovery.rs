use crate::{models::Revision, workspace::hash};
use std::{fs, io::Write, path::{Path, PathBuf}, time::{SystemTime, UNIX_EPOCH}};

fn folder(base: &Path, root: &Path, path: &str) -> PathBuf {
    base.join("recovery").join(hash(root.to_string_lossy().as_bytes())).join(hash(path.as_bytes()))
}
pub fn revisions(base: &Path, root: &Path, path: &str) -> Result<Vec<Revision>, String> {
    let folder = folder(base, root, path);
    if !folder.exists() { return Ok(Vec::new()); }
    let mut result = Vec::new();
    for item in fs::read_dir(&folder).map_err(|e| e.to_string())? {
        let item = item.map_err(|e| e.to_string())?;
        if item.path().extension().and_then(|e| e.to_str()) == Some("json") {
            if let Ok(bytes) = fs::read(item.path()) {
                if let Ok(revision) = serde_json::from_slice::<Revision>(&bytes) { result.push(revision); }
            }
        }
    }
    result.sort_by(|a, b| b.date.cmp(&a.date));
    Ok(result)
}
pub fn store(base: &Path, root: &Path, path: &str, text: &str, kind: &str) -> Result<(), String> {
    let folder = folder(base, root, path);
    fs::create_dir_all(&folder).map_err(|e| e.to_string())?;
    let previous = revisions(base, root, path)?;
    let date = SystemTime::now().duration_since(UNIX_EPOCH).map_err(|e| e.to_string())?.as_millis() as u64;
    let id = uuid::Uuid::new_v4().to_string();
    let revision = Revision { id: id.clone(), date, kind: kind.into() };
    let mut file = fs::OpenOptions::new().write(true).create_new(true).open(folder.join(format!("{id}.md"))).map_err(|e| e.to_string())?;
    file.write_all(text.as_bytes()).and_then(|_| file.sync_all()).map_err(|e| e.to_string())?;
    let metadata = serde_json::to_vec(&revision).map_err(|e| e.to_string())?;
    let mut meta = fs::OpenOptions::new().write(true).create_new(true).open(folder.join(format!("{id}.json"))).map_err(|e| e.to_string())?;
    meta.write_all(&metadata).and_then(|_| meta.sync_all()).map_err(|e| e.to_string())?;
    // Prune only copies indexed for this workspace/document after the new copy is durable.
    let keep = if kind == "draft" { 0 } else { 19 };
    for old in previous.iter().filter(|r| r.kind == kind).skip(keep) {
        if uuid::Uuid::parse_str(&old.id).is_ok() {
            let _ = fs::remove_file(folder.join(format!("{}.md", old.id)));
            let _ = fs::remove_file(folder.join(format!("{}.json", old.id)));
        }
    }
    Ok(())
}
pub fn read(base: &Path, root: &Path, path: &str, id: &str) -> Result<String, String> {
    uuid::Uuid::parse_str(id).map_err(|_| "Invalid recovery ID")?;
    if !revisions(base, root, path)?.iter().any(|r| r.id == id) { return Err("Recovery copy not found".into()); }
    fs::read_to_string(folder(base, root, path).join(format!("{id}.md"))).map_err(|e| e.to_string())
}
