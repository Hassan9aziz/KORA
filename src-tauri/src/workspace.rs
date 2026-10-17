// Native filesystem operations for the selected Markdown workspace.
// Callers supply the selected root; helpers validate relative paths before I/O.
// Writes preserve a recovery copy and check content versions, but cannot lock out external editors.

use crate::models::{Entry, FileSnapshot};
use sha2::{Digest, Sha256};
use std::{
    fs,
    io::Write,
    path::{Component, Path, PathBuf},
    sync::Mutex,
};

// Mutex allows callers to coordinate access to the optional selected workspace root.
#[derive(Default)]
pub struct Workspace(pub Mutex<Option<PathBuf>>);

// A SHA-256 content digest acts as a version identifier, not an encryption mechanism.
pub fn hash(bytes: &[u8]) -> String {
    format!("{:x}", Sha256::digest(bytes))
}
// Validate each path segment before joining it to the root. Reject traversal and
// Windows-reserved names so user input cannot directly choose arbitrary paths.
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
// Resolve an existing path, or a new leaf whose parent already exists.
// Canonicalization resolves the filesystem path before the root-containment check.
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
// Add Markdown-extension and regular-file checks to the general path validation.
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
// Read UTF-8 text and its byte-based version together. Reject undecodable or
// NUL-containing input rather than silently rewriting unsupported content.
pub fn read(target: &Path) -> Result<FileSnapshot, String> {
    let bytes = fs::read(target).map_err(|e| e.to_string())?;
    let version = hash(&bytes);
    let text = String::from_utf8(bytes).map_err(|_| "Unsupported encoding. Kora only writes valid UTF-8; convert a copy in another editor first.")?;
    if text.contains('\0') {
        return Err("Binary or unsupported encoded content".into());
    }
    Ok(FileSnapshot { text, version })
}
// Save only when the current disk contents match the version the editor read.
// Result carries either the new version or an error message for the session.
pub fn write(
    root: &Path,
    recovery_base: &Path,
    path: &str,
    text: &str,
    expected: &str,
) -> Result<String, String> {
    let target = document(root, path, false)?;
    // Do not prepare a read-only temporary replacement that Windows cannot clean
    // up after a failed rename. The session has already retained the edit draft.
    if fs::metadata(&target).map_err(|e| e.to_string())?.permissions().readonly() {
        return Err("This file is read-only. Make it writable or export a copy of your edits.".into());
    }
    let before = read(&target)?;
    if before.version != expected {
        return Err("CONFLICT: File changed outside Kora. Reload or export your edits.".into());
    }
    // Preserve the previous disk text first. A recovery failure stops this save.
    crate::recovery::store(recovery_base, root, path, &before.text, "before-save")?;
    // Prepare the replacement in the target directory rather than truncating the live file.
    let mut temp = tempfile::NamedTempFile::new_in(target.parent().ok_or("Missing parent")?)
        .map_err(|e| e.to_string())?;
    // Write every byte, then request synchronization before replacing the target.
    temp.write_all(text.as_bytes())
        .and_then(|_| temp.as_file().sync_all())
        .map_err(|e| e.to_string())?;
    // Carry forward the existing file permissions to the replacement.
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
    // Replace the target using the prepared temporary file after the second version check.
    temp.persist(&target).map_err(|e| e.to_string())?;
    // Read back the result and detect an immediate outside change where possible.
    let after = read(&target)?;
    if after.text != text {
        return Err("CONFLICT: File changed immediately after save.".into());
    }
    Ok(after.version)
}
// Validate both paths and expected content before renaming. Copy history so the
// new name can still locate previous revisions; refuse to replace another file.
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
    // Windows expects UTF-16 strings ending with a zero code unit.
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

// These tests use temporary directories and Unicode fixtures to exercise file
// preservation, conflicts and path handling without using actual user documents.
#[cfg(test)]
mod tests {
    use super::*;

    // Simulate an offline/moved file and Windows read-only attribute on disposable
    // files. Failed saves must preserve the existing bytes and the caller's draft.
    #[test]
    fn unavailable_and_readonly_files_keep_drafts_and_original_bytes() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().canonicalize().unwrap();
        let recovery = tempfile::tempdir().unwrap();
        let target = root.join("protected.md");
        fs::write(&target, "original").unwrap();
        let version = read(&target).unwrap().version;
        crate::recovery::store(recovery.path(), &root, "protected.md", "unsaved", "draft").unwrap();
        let original_permissions = fs::metadata(&target).unwrap().permissions();
        let mut readonly = original_permissions.clone();
        readonly.set_readonly(true);
        fs::set_permissions(&target, readonly).unwrap();
        let result = write(&root, recovery.path(), "protected.md", "unsaved", &version);
        // Restore permissions even when an assertion fails, so temp cleanup can run.
        fs::set_permissions(&target, original_permissions).unwrap();
        assert!(result.is_err());
        assert_eq!(fs::read_to_string(&target).unwrap(), "original");
        fs::rename(&target, root.join("moved.md")).unwrap();
        assert!(write(&root, recovery.path(), "protected.md", "unsaved", &version).is_err());
        assert!(!target.exists());
        assert_eq!(fs::read_to_string(root.join("moved.md")).unwrap(), "original");
        let draft = crate::recovery::revisions(recovery.path(), &root, "protected.md").unwrap()
            .into_iter().find(|item| item.kind == "draft").unwrap();
        assert_eq!(crate::recovery::read(recovery.path(), &root, "protected.md", &draft.id).unwrap(), "unsaved");
    }

    // Exercise real disk I/O with a large, disposable UTF-8 file. The repeated
    // Unicode escapes become Urdu characters at runtime; no original writing is read.
    // A successful result covers these storage functions, not UI responsiveness.
    #[test]
    fn large_document_save_reopen_and_recovery_preserve_bytes() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().canonicalize().unwrap();
        let recovery = tempfile::tempdir().unwrap();
        let path = "large.md";
        // Five words per repetition plus the heading produce more than 300,000 words.
        let paragraph = "Writing ideas \u{0627}\u{0631}\u{062f}\u{0648} \u{0627}\u{0644}\u{0641}\u{0627}\u{0638} words ".repeat(60_001);
        let before = format!("\u{feff}# Large document\r\n{paragraph}\r\n");
        fs::write(root.join(path), &before).unwrap();
        let snapshot = read(&root.join(path)).unwrap();
        let after = format!("{before}Saved ending.\r\n");
        let started = std::time::Instant::now();
        let version = write(&root, recovery.path(), path, &after, &snapshot.version).unwrap();
        // Read a fresh snapshot rather than trusting the write function's return value.
        let reopened = read(&root.join(path)).unwrap();
        assert_eq!(reopened.text.as_bytes(), after.as_bytes());
        assert_eq!(reopened.version, version);
        let history = crate::recovery::revisions(recovery.path(), &root, path).unwrap();
        let prior = crate::recovery::read(recovery.path(), &root, path, &history[0].id).unwrap();
        assert_eq!(prior.as_bytes(), before.as_bytes());
        eprintln!("Native large-file save/reopen/recovery: {} bytes, {:?}", after.len(), started.elapsed());
        // Temporary directories remove only these test-created files when dropped.
    }

    #[test]
    fn save_preserves_utf8_and_prior_bytes_and_rejects_conflicts() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().canonicalize().unwrap();
        let recovery = tempfile::tempdir().unwrap();
        let path = "writing.md";
        let before = "\u{feff}# \u{0627}\u{0631}\u{062f}\u{0648}\r\nHello  \r\n";
        fs::write(root.join(path), before).unwrap();
        let snapshot = read(&root.join(path)).unwrap();
        let after = "\u{feff}# \u{0627}\u{0631}\u{062f}\u{0648}\r\nUpdated  \r\n";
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
        fs::write(root.join("\u{0627}\u{0631}\u{062f}\u{0648}.md"), "keep me").unwrap();
        crate::recovery::store(recovery.path(), &root, "\u{0627}\u{0631}\u{062f}\u{0648}.md", "older", "before-save").unwrap();
        let version = read(&root.join("\u{0627}\u{0631}\u{062f}\u{0648}.md")).unwrap().version;
        assert!(rename(&root, recovery.path(), "\u{0627}\u{0631}\u{062f}\u{0648}.md", "../outside.md", &version).is_err());
        let moved = rename(&root, recovery.path(), "\u{0627}\u{0631}\u{062f}\u{0648}.md", "folder/new.md", &version).unwrap();
        assert_eq!(moved.text, "keep me");
        assert!(!root.join("\u{0627}\u{0631}\u{062f}\u{0648}.md").exists());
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
// List one directory level for lazy tree navigation; skip hidden entries and links.
// Return directories and Markdown files, with directories sorted before files.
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
