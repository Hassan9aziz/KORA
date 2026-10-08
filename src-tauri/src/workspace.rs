use crate::models::{Entry, FileSnapshot};
use sha2::{Digest, Sha256};
use std::{fs, path::{Component, Path, PathBuf}, sync::Mutex};

#[derive(Default)]
pub struct Workspace(pub Mutex<Option<PathBuf>>);

pub fn hash(bytes: &[u8]) -> String { format!("{:x}", Sha256::digest(bytes)) }
pub fn relative(path: &str) -> Result<PathBuf, String> {
    if path.is_empty() || path.contains('\\') { return Err("Invalid relative path".into()); }
    for part in path.split('/') {
        let stem = part.split('.').next().unwrap_or("").to_ascii_uppercase();
        let reserved = ["CON", "PRN", "AUX", "NUL"].contains(&stem.as_str())
            || (stem.len() == 4 && (stem.starts_with("COM") || stem.starts_with("LPT")) && matches!(stem.as_bytes()[3], b'1'..=b'9'));
        if part.is_empty() || part == "." || part == ".." || part.ends_with('.') || part.ends_with(' ')
            || part.chars().any(|c| c.is_control() || ":<>\"|?*".contains(c)) || reserved {
            return Err("Invalid file or folder name".into());
        }
    }
    let result = PathBuf::from(path);
    if result.components().any(|part| !matches!(part, Component::Normal(_))) { return Err("Path must stay inside the workspace".into()); }
    Ok(result)
}
pub fn resolve(root: &Path, path: &str, new: bool) -> Result<PathBuf, String> {
    let target = root.join(relative(path)?);
    // Reject links at every level, including links pointing back inside the root.
    let mut current = root.to_path_buf();
    for component in relative(path)?.components() {
        current.push(component);
        match fs::symlink_metadata(&current) {
            Ok(meta) if meta.file_type().is_symlink() => return Err("Symbolic links are not supported".into()),
            Ok(_) => {},
            Err(error) if new && current == target && error.kind() == std::io::ErrorKind::NotFound => {},
            Err(error) => return Err(error.to_string()),
        }
    }
    let canonical = if new { target.parent().ok_or("Missing parent")?.canonicalize() } else { target.canonicalize() }.map_err(|e| e.to_string())?;
    if !canonical.starts_with(root) { return Err("Path leaves the selected workspace".into()); }
    Ok(target)
}
pub fn document(root: &Path, path: &str, new: bool) -> Result<PathBuf, String> {
    let target = resolve(root, path, new)?;
    let ext = target.extension().and_then(|e| e.to_str()).unwrap_or("").to_ascii_lowercase();
    if ext != "md" && ext != "markdown" { return Err("Only Markdown files are supported".into()); }
    if !new && !target.is_file() { return Err("Not a regular file".into()); }
    Ok(target)
}
pub fn read(target: &Path) -> Result<FileSnapshot, String> {
    let bytes = fs::read(target).map_err(|e| e.to_string())?;
    let version = hash(&bytes);
    let text = String::from_utf8(bytes).map_err(|_| "Unsupported encoding. Kora only writes valid UTF-8; convert a copy in another editor first.")?;
    if text.contains('\0') { return Err("Binary or unsupported encoded content".into()); }
    Ok(FileSnapshot { text, version })
}
pub fn list(root: &Path, path: &str) -> Result<Vec<Entry>, String> {
    let target = if path.is_empty() { root.to_path_buf() } else { resolve(root, path, false)? };
    let mut result = Vec::new();
    for entry in fs::read_dir(target).map_err(|e| e.to_string())? {
        let entry = entry.map_err(|e| e.to_string())?;
        let name = entry.file_name().to_string_lossy().to_string();
        let kind = entry.file_type().map_err(|e| e.to_string())?;
        if name.starts_with('.') || kind.is_symlink() { continue; }
        let lower = name.to_ascii_lowercase();
        if kind.is_dir() || (kind.is_file() && (lower.ends_with(".md") || lower.ends_with(".markdown"))) {
            result.push(Entry { path: if path.is_empty() { name.clone() } else { format!("{path}/{name}") }, name, kind: if kind.is_dir() { "directory" } else { "file" }.into() });
        }
    }
    result.sort_by(|a, b| a.kind.cmp(&b.kind).then(a.name.to_lowercase().cmp(&b.name.to_lowercase())));
    Ok(result)
}
