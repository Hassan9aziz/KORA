use crate::{models::Revision, workspace::hash};
use std::{
    fs,
    io::Write,
    path::{Path, PathBuf},
    time::{SystemTime, UNIX_EPOCH},
};

fn folder(base: &Path, root: &Path, path: &str) -> PathBuf {
    base.join("recovery")
        .join(hash(root.to_string_lossy().as_bytes()))
        .join(hash(path.as_bytes()))
}
pub fn revisions(base: &Path, root: &Path, path: &str) -> Result<Vec<Revision>, String> {
    let folder = folder(base, root, path);
    if !folder.exists() {
        return Ok(Vec::new());
    }
    let mut result = Vec::new();
    for item in fs::read_dir(&folder).map_err(|e| e.to_string())? {
        let item = item.map_err(|e| e.to_string())?;
        if item.path().extension().and_then(|e| e.to_str()) == Some("json") {
            if let Ok(bytes) = fs::read(item.path()) {
                if let Ok(revision) = serde_json::from_slice::<Revision>(&bytes) {
                    result.push(revision);
                }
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
    let date = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_err(|e| e.to_string())?
        .as_millis() as u64;
    let id = uuid::Uuid::new_v4().to_string();
    let revision = Revision {
        id: id.clone(),
        date,
        kind: kind.into(),
    };
    let mut file = fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(folder.join(format!("{id}.md")))
        .map_err(|e| e.to_string())?;
    file.write_all(text.as_bytes())
        .and_then(|_| file.sync_all())
        .map_err(|e| e.to_string())?;
    let metadata = serde_json::to_vec(&revision).map_err(|e| e.to_string())?;
    let mut meta = fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(folder.join(format!("{id}.json")))
        .map_err(|e| e.to_string())?;
    meta.write_all(&metadata)
        .and_then(|_| meta.sync_all())
        .map_err(|e| e.to_string())?;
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
    if !revisions(base, root, path)?.iter().any(|r| r.id == id) {
        return Err("Recovery copy not found".into());
    }
    fs::read_to_string(folder(base, root, path).join(format!("{id}.md"))).map_err(|e| e.to_string())
}
pub fn copy_history(
    base: &Path,
    root: &Path,
    source: &str,
    destination: &str,
) -> Result<(), String> {
    let target = folder(base, root, destination);
    fs::create_dir_all(&target).map_err(|e| e.to_string())?;
    for item in revisions(base, root, source)? {
        uuid::Uuid::parse_str(&item.id).map_err(|_| "Invalid recovery ID")?;
        let text = read(base, root, source, &item.id)?;
        // IDs are globally unique; an existing copy is left intact on retry.
        for (extension, bytes) in [
            ("md", text.into_bytes()),
            (
                "json",
                serde_json::to_vec(&item).map_err(|e| e.to_string())?,
            ),
        ] {
            let mut temp = tempfile::NamedTempFile::new_in(&target).map_err(|e| e.to_string())?;
            temp.write_all(&bytes)
                .and_then(|_| temp.as_file().sync_all())
                .map_err(|e| e.to_string())?;
            if let Err(error) =
                temp.persist_noclobber(target.join(format!("{}.{extension}", item.id)))
            {
                if error.error.kind() != std::io::ErrorKind::AlreadyExists {
                    return Err(error.to_string());
                }
            }
        }
    }
    // Merge history from a previously used destination name with bounded retention.
    let mut drafts = 0;
    let mut saved = 0;
    for item in revisions(base, root, destination)? {
        let count = if item.kind == "draft" {
            drafts += 1;
            drafts
        } else {
            saved += 1;
            saved
        };
        if count > if item.kind == "draft" { 1 } else { 20 } {
            uuid::Uuid::parse_str(&item.id).map_err(|_| "Invalid recovery ID")?;
            let _ = fs::remove_file(target.join(format!("{}.md", item.id)));
            let _ = fs::remove_file(target.join(format!("{}.json", item.id)));
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn retention_and_workspace_isolation() {
        let base = tempfile::tempdir().unwrap();
        let first = Path::new("workspace-one");
        let second = Path::new("workspace-two");
        for n in 0..25 {
            store(base.path(), first, "a.md", &n.to_string(), "before-save").unwrap();
        }
        for n in 0..3 {
            store(base.path(), first, "a.md", &n.to_string(), "draft").unwrap();
        }
        let items = revisions(base.path(), first, "a.md").unwrap();
        assert_eq!(items.iter().filter(|i| i.kind == "before-save").count(), 20);
        assert_eq!(items.iter().filter(|i| i.kind == "draft").count(), 1);
        assert!(revisions(base.path(), second, "a.md").unwrap().is_empty());
        assert!(read(base.path(), first, "a.md", "../secret").is_err());
        assert!(read(base.path(), second, "a.md", &items[0].id).is_err());
    }
}
