use crate::models::{Entry, FileSnapshot};
use sha2::{Digest, Sha256};
use std::{
    fs,
    io::Write,
    path::{Component, Path, PathBuf},
    sync::Mutex,
};

#[derive(Default)]
pub struct Workspace(pub Mutex<Option<PathBuf>>);

pub fn hash(bytes: &[u8]) -> String {
    format!("{:x}", Sha256::digest(bytes))
}
pub fn relative(path: &str) -> Result<PathBuf, String> {
    if path.is_empty() || path.contains('\\') {
        return Err("Invalid relative path".into());
    }
    for part in path.split('/') {
        let stem = part.split('.').next().unwrap_or("").to_ascii_uppercase();
        let reserved = ["CON", "PRN", "AUX", "NUL"].contains(&stem.as_str())
            || (stem.len() == 4
                && (stem.starts_with("COM") || stem.starts_with("LPT"))
                && matches!(stem.as_bytes()[3], b'1'..=b'9'));
        if part.is_empty()
            || part == "."
            || part == ".."
            || part.ends_with('.')
            || part.ends_with(' ')
            || part
                .chars()
                .any(|c| c.is_control() || ":<>\"|?*".contains(c))
            || reserved
        {
            return Err("Invalid file or folder name".into());
        }
    }
    let result = PathBuf::from(path);
    if result
        .components()
        .any(|part| !matches!(part, Component::Normal(_)))
    {
        return Err("Path must stay inside the workspace".into());
    }
    Ok(result)
}
pub fn resolve(root: &Path, path: &str, new: bool) -> Result<PathBuf, String> {
    let target = root.join(relative(path)?);
    // Reject links at every level, including links pointing back inside the root.
    let mut current = root.to_path_buf();
    for component in relative(path)?.components() {
        current.push(component);
        match fs::symlink_metadata(&current) {
            Ok(meta) if meta.file_type().is_symlink() => {
                return Err("Symbolic links are not supported".into())
            }
            Ok(_) => {}
            Err(error)
                if new && current == target && error.kind() == std::io::ErrorKind::NotFound => {}
            Err(error) => return Err(error.to_string()),
        }
    }
    let canonical = if new {
        target.parent().ok_or("Missing parent")?.canonicalize()
    } else {
        target.canonicalize()
    }
    .map_err(|e| e.to_string())?;
    if !canonical.starts_with(root) {
        return Err("Path leaves the selected workspace".into());
    }
    Ok(target)
}
pub fn document(root: &Path, path: &str, new: bool) -> Result<PathBuf, String> {
    let target = resolve(root, path, new)?;
    let ext = target
        .extension()
        .and_then(|e| e.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    if ext != "md" && ext != "markdown" {
        return Err("Only Markdown files are supported".into());
    }
    if !new && !target.is_file() {
        return Err("Not a regular file".into());
    }
    Ok(target)
}
pub fn read(target: &Path) -> Result<FileSnapshot, String> {
    let bytes = fs::read(target).map_err(|e| e.to_string())?;
    let version = hash(&bytes);
    let text = String::from_utf8(bytes).map_err(|_| "Unsupported encoding. Kora only writes valid UTF-8; convert a copy in another editor first.")?;
    if text.contains('\0') {
        return Err("Binary or unsupported encoded content".into());
    }
    Ok(FileSnapshot { text, version })
}
pub fn write(
    root: &Path,
    recovery_base: &Path,
    path: &str,
    text: &str,
    expected: &str,
) -> Result<String, String> {
    let target = document(root, path, false)?;
    let before = read(&target)?;
    if before.version != expected {
        return Err("CONFLICT: File changed outside Kora. Reload or export your edits.".into());
    }
    crate::recovery::store(recovery_base, root, path, &before.text, "before-save")?;
    let mut temp = tempfile::NamedTempFile::new_in(target.parent().ok_or("Missing parent")?)
        .map_err(|e| e.to_string())?;
    temp.write_all(text.as_bytes())
        .and_then(|_| temp.as_file().sync_all())
        .map_err(|e| e.to_string())?;
    temp.as_file()
        .set_permissions(
            fs::metadata(&target)
                .map_err(|e| e.to_string())?
                .permissions(),
        )
        .map_err(|e| e.to_string())?;
    // Outside writers still have a narrow race; this is not cross-process compare-and-swap.
    let target = document(root, path, false)?;
    if read(&target)?.version != expected {
        return Err("CONFLICT: File changed while preparing save.".into());
    }
    temp.persist(&target).map_err(|e| e.to_string())?;
    let after = read(&target)?;
    if after.text != text {
        return Err("CONFLICT: File changed immediately after save.".into());
    }
    Ok(after.version)
}
pub fn rename(
    root: &Path,
    recovery_base: &Path,
    source: &str,
    destination: &str,
    expected: &str,
) -> Result<FileSnapshot, String> {
    let from = document(root, source, false)?;
    let to = document(root, destination, true)?;
    if to.exists() {
        return Err(
            "A file or folder already uses that name. Choose a different destination.".into(),
        );
    }
    let before = read(&from)?;
    if before.version != expected {
        return Err("CONFLICT: File changed before rename. Reload it first.".into());
    }
    crate::recovery::copy_history(recovery_base, root, source, destination)?;
    let from = document(root, source, false)?;
    let to = document(root, destination, true)?;
    if read(&from)?.version != expected {
        return Err("CONFLICT: File changed while preparing rename.".into());
    }
    rename_no_replace(&from, &to)?;
    Ok(before)
}
#[cfg(windows)]
fn rename_no_replace(from: &Path, to: &Path) -> Result<(), String> {
    use std::os::windows::ffi::OsStrExt;
    let from: Vec<u16> = from.as_os_str().encode_wide().chain(Some(0)).collect();
    let to: Vec<u16> = to.as_os_str().encode_wide().chain(Some(0)).collect();
    // No REPLACE_EXISTING or COPY_ALLOWED: never clobber a destination, even if it
    // appears after validation. Both null-terminated buffers live through the call.
    let result = unsafe {
        windows_sys::Win32::Storage::FileSystem::MoveFileExW(from.as_ptr(), to.as_ptr(), 0)
    };
    if result == 0 {
        Err(std::io::Error::last_os_error().to_string())
    } else {
        Ok(())
    }
}
#[cfg(not(windows))]
fn rename_no_replace(_from: &Path, _to: &Path) -> Result<(), String> {
    Err("Safe rename is currently supported by the Windows desktop app.".into())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn save_preserves_utf8_and_prior_bytes_and_rejects_conflicts() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().canonicalize().unwrap();
        let recovery = tempfile::tempdir().unwrap();
        let path = "writing.md";
        let before = "\u{feff}# اردو\r\nHello  \r\n";
        fs::write(root.join(path), before).unwrap();
        let snapshot = read(&root.join(path)).unwrap();
        let after = "\u{feff}# اردو\r\nUpdated  \r\n";
        let version = write(&root, recovery.path(), path, after, &snapshot.version).unwrap();
        assert_eq!(read(&root.join(path)).unwrap().text, after);
        assert_eq!(version, hash(after.as_bytes()));
        let history = crate::recovery::revisions(recovery.path(), &root, path).unwrap();
        assert_eq!(
            crate::recovery::read(recovery.path(), &root, path, &history[0].id).unwrap(),
            before
        );
        fs::write(root.join(path), "outside edit").unwrap();
        assert!(write(&root, recovery.path(), path, "my edit", &version)
            .unwrap_err()
            .starts_with("CONFLICT:"));
        assert_eq!(fs::read_to_string(root.join(path)).unwrap(), "outside edit");
    }
    #[test]
    fn invalid_paths_and_encodings_cannot_be_opened() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().canonicalize().unwrap();
        for path in [
            "../secret.md",
            "/secret.md",
            "C:/secret.md",
            "a\\b.md",
            "CON.md",
            "a/../b.md",
            "x.md ",
        ] {
            assert!(relative(path).is_err(), "{path}");
        }
        fs::write(root.join("bad.md"), [0xff, 0xfe]).unwrap();
        assert!(read(&root.join("bad.md")).is_err());
        fs::write(root.join("null.md"), [0, 1]).unwrap();
        assert!(read(&root.join("null.md")).is_err());
        assert!(document(&root, "other.txt", true).is_err());
    }
    #[test]
    fn failed_recovery_prevents_overwrite() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().canonicalize().unwrap();
        fs::write(root.join("a.md"), "original").unwrap();
        let snapshot = read(&root.join("a.md")).unwrap();
        let invalid_base = root.join("file-instead-of-directory");
        fs::write(&invalid_base, "x").unwrap();
        assert!(write(
            &root,
            &invalid_base,
            "a.md",
            "replacement",
            &snapshot.version
        )
        .is_err());
        assert_eq!(read(&root.join("a.md")).unwrap().text, "original");
    }
    #[test]
    #[cfg(windows)]
    fn rename_moves_unicode_files_with_history_and_never_replaces() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().canonicalize().unwrap();
        let recovery = tempfile::tempdir().unwrap();
        fs::create_dir(root.join("folder")).unwrap();
        fs::write(root.join("اردو.md"), "keep me").unwrap();
        crate::recovery::store(recovery.path(), &root, "اردو.md", "older", "before-save").unwrap();
        let version = read(&root.join("اردو.md")).unwrap().version;
        assert!(rename(&root, recovery.path(), "اردو.md", "../outside.md", &version).is_err());
        let moved = rename(&root, recovery.path(), "اردو.md", "folder/new.md", &version).unwrap();
        assert_eq!(moved.text, "keep me");
        assert!(!root.join("اردو.md").exists());
        let history = crate::recovery::revisions(recovery.path(), &root, "folder/new.md").unwrap();
        assert_eq!(
            crate::recovery::read(recovery.path(), &root, "folder/new.md", &history[0].id).unwrap(),
            "older"
        );
        fs::write(root.join("exists.md"), "different").unwrap();
        assert!(rename_no_replace(&root.join("folder/new.md"), &root.join("exists.md")).is_err());
        assert_eq!(
            fs::read_to_string(root.join("exists.md")).unwrap(),
            "different"
        );
        assert!(rename(&root, recovery.path(), "folder/new.md", "other.md", "stale").is_err());
        assert!(root.join("folder/new.md").exists());
    }
}
pub fn list(root: &Path, path: &str) -> Result<Vec<Entry>, String> {
    let target = if path.is_empty() {
        root.to_path_buf()
    } else {
        resolve(root, path, false)?
    };
    let mut result = Vec::new();
    for entry in fs::read_dir(target).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let name = entry.file_name().to_string_lossy().to_string();
        let kind = entry.file_type().map_err(|e| e.to_string())?;
        if name.starts_with('.') || kind.is_symlink() {
            continue;
        }
        let lower = name.to_ascii_lowercase();
        if kind.is_dir()
            || (kind.is_file() && (lower.ends_with(".md") || lower.ends_with(".markdown")))
        {
            result.push(Entry {
                path: if path.is_empty() {
                    name.clone()
                } else {
                    format!("{path}/{name}")
                },
                name,
                kind: if kind.is_dir() { "directory" } else { "file" }.into(),
            });
        }
    }
    result.sort_by(|a, b| {
        a.kind
            .cmp(&b.kind)
            .then(a.name.to_lowercase().cmp(&b.name.to_lowercase()))
    });
    Ok(result)
}
