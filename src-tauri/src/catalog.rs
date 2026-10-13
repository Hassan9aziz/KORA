use crate::{models::WorkspaceInfo, workspace::hash};
use serde::{Deserialize, Serialize};
use std::{
    fs,
    io::Write,
    path::{Path, PathBuf},
};

#[derive(Serialize, Deserialize)]
struct Remembered {
    path: PathBuf,
}

fn entries(base: &Path) -> Result<Vec<Remembered>, String> {
    match fs::read(base.join("workspaces.json")) {
        Ok(bytes) => serde_json::from_slice(&bytes).map_err(|e| e.to_string()),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(Vec::new()),
        Err(e) => Err(e.to_string()),
    }
}
pub fn info(path: &Path) -> WorkspaceInfo {
    WorkspaceInfo {
        name: path
            .file_name()
            .unwrap_or(path.as_os_str())
            .to_string_lossy()
            .into(),
        key: hash(path.to_string_lossy().as_bytes()),
    }
}
fn write(base: &Path, entries: &[Remembered]) -> Result<(), String> {
    fs::create_dir_all(base).map_err(|e| e.to_string())?;
    let mut temp = tempfile::NamedTempFile::new_in(base).map_err(|e| e.to_string())?;
    temp.write_all(&serde_json::to_vec(entries).map_err(|e| e.to_string())?)
        .and_then(|_| temp.as_file().sync_all())
        .map_err(|e| e.to_string())?;
    temp.persist(base.join("workspaces.json"))
        .map_err(|e| e.to_string())?;
    Ok(())
}
pub fn remember(base: &Path, path: &Path) -> Result<(), String> {
    let mut items = entries(base)?;
    items.retain(|item| item.path != path);
    items.insert(
        0,
        Remembered {
            path: path.to_path_buf(),
        },
    );
    items.truncate(8);
    write(base, &items)
}
pub fn list(base: &Path) -> Result<Vec<WorkspaceInfo>, String> {
    Ok(entries(base)?.iter().map(|item| info(&item.path)).collect())
}
pub fn find(base: &Path, key: &str) -> Result<PathBuf, String> {
    let item = entries(base)?
        .into_iter()
        .find(|item| info(&item.path).key == key)
        .ok_or("Workspace is no longer in recent folders. Choose it again.")?;
    let path = item
        .path
        .canonicalize()
        .map_err(|_| "This folder is unavailable. Reconnect its drive or choose another folder.")?;
    if !path.is_dir() || info(&path).key != key {
        return Err("The folder location changed. Choose it again.".into());
    }
    Ok(path)
}
pub fn forget(base: &Path, key: &str) -> Result<(), String> {
    let mut items = entries(base)?;
    items.retain(|item| info(&item.path).key != key);
    write(base, &items)
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn recent_folders_are_bounded_and_only_registered_keys_reopen() {
        let base = tempfile::tempdir().unwrap();
        let root = tempfile::tempdir().unwrap();
        for n in 0..10 {
            let p = root.path().join(n.to_string());
            fs::create_dir(&p).unwrap();
            remember(base.path(), &p.canonicalize().unwrap()).unwrap();
        }
        let recent = list(base.path()).unwrap();
        assert_eq!(recent.len(), 8);
        assert_eq!(recent[0].name, "9");
        assert!(find(base.path(), "../../secret").is_err());
        let key = recent[0].key.clone();
        assert!(find(base.path(), &key).unwrap().ends_with("9"));
        forget(base.path(), &key).unwrap();
        assert!(find(base.path(), &key).is_err());
        assert!(root.path().join("9").exists());
    }
}
