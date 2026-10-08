mod models;
mod recovery;
mod workspace;

use models::{Entry, FileSnapshot, Revision, WorkspaceInfo};
use std::{fs, io::Write, path::PathBuf};
use tauri::{Manager, State};
use tauri_plugin_dialog::DialogExt;
use workspace::Workspace;

fn root(state: &Workspace) -> Result<std::sync::MutexGuard<'_, Option<PathBuf>>, String> { state.0.lock().map_err(|_| "Workspace lock unavailable".into()) }
fn recovery_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> { app.path().app_data_dir().map_err(|e| e.to_string()) }

#[tauri::command]
async fn choose_workspace(app: tauri::AppHandle, state: State<'_, Workspace>) -> Result<Option<WorkspaceInfo>, String> {
    let dialog_app = app.clone();
    let selected = tauri::async_runtime::spawn_blocking(move || dialog_app.dialog().file().blocking_pick_folder()).await.map_err(|e| e.to_string())?;
    let Some(selected) = selected else { return Ok(None); };
    let selected = selected.into_path().map_err(|e| e.to_string())?.canonicalize().map_err(|e| e.to_string())?;
    if !selected.is_dir() { return Err("Choose a folder".into()); }
    let info = WorkspaceInfo { name: selected.file_name().unwrap_or(selected.as_os_str()).to_string_lossy().into(), key: workspace::hash(selected.to_string_lossy().as_bytes()) };
    *root(&state)? = Some(selected);
    Ok(Some(info))
}

// Async commands run off the window event handler. The workspace mutex serializes native I/O.
#[tauri::command]
async fn list_directory(path: String, state: State<'_, Workspace>) -> Result<Vec<Entry>, String> {
    let guard = root(&state)?; let selected = guard.as_ref().ok_or("Open a folder first")?;
    workspace::list(selected, &path)
}
#[tauri::command]
async fn read_document(path: String, state: State<'_, Workspace>) -> Result<FileSnapshot, String> {
    let guard = root(&state)?; let selected = guard.as_ref().ok_or("Open a folder first")?;
    workspace::read(&workspace::document(selected, &path, false)?)
}
#[tauri::command]
async fn write_document(path: String, text: String, expected_version: String, app: tauri::AppHandle, state: State<'_, Workspace>) -> Result<String, String> {
    let guard = root(&state)?; let selected = guard.as_ref().ok_or("Open a folder first")?;
    let target = workspace::document(selected, &path, false)?;
    let before = workspace::read(&target)?;
    if before.version != expected_version { return Err("CONFLICT: File changed outside Kora. Reload or export your edits.".into()); }
    recovery::store(&recovery_dir(&app)?, selected, &path, &before.text, "before-save")?;
    let mut temp = tempfile::NamedTempFile::new_in(target.parent().ok_or("Missing parent")?).map_err(|e| e.to_string())?;
    temp.write_all(text.as_bytes()).and_then(|_| temp.as_file().sync_all()).map_err(|e| e.to_string())?;
    temp.as_file().set_permissions(fs::metadata(&target).map_err(|e| e.to_string())?.permissions()).map_err(|e| e.to_string())?;
    // Recheck immediately before replacement. Arbitrary outside writers still have a narrow race;
    // neither this nor OneDrive is an inter-application compare-and-swap protocol.
    let target = workspace::document(selected, &path, false)?;
    if workspace::read(&target)?.version != expected_version { return Err("CONFLICT: File changed while preparing save.".into()); }
    temp.persist(&target).map_err(|e| e.to_string())?;
    let after = workspace::read(&target)?;
    if after.text != text { return Err("CONFLICT: File changed immediately after save.".into()); }
    Ok(after.version)
}
#[tauri::command]
async fn create_document(path: String, state: State<'_, Workspace>) -> Result<(), String> {
    let guard = root(&state)?; let selected = guard.as_ref().ok_or("Open a folder first")?;
    let target = workspace::document(selected, &path, true)?;
    fs::OpenOptions::new().create_new(true).write(true).open(target).and_then(|file| file.sync_all()).map_err(|e| e.to_string())
}
#[tauri::command]
async fn create_directory(path: String, state: State<'_, Workspace>) -> Result<(), String> {
    let guard = root(&state)?; let selected = guard.as_ref().ok_or("Open a folder first")?;
    fs::create_dir(workspace::resolve(selected, &path, true)?).map_err(|e| e.to_string())
}
#[tauri::command]
async fn save_draft(path: String, text: String, app: tauri::AppHandle, state: State<'_, Workspace>) -> Result<(), String> {
    let guard = root(&state)?; let selected = guard.as_ref().ok_or("Open a folder first")?;
    workspace::relative(&path)?;
    recovery::store(&recovery_dir(&app)?, selected, &path, &text, "draft")
}
#[tauri::command]
async fn list_revisions(path: String, app: tauri::AppHandle, state: State<'_, Workspace>) -> Result<Vec<Revision>, String> {
    let guard = root(&state)?; let selected = guard.as_ref().ok_or("Open a folder first")?;
    workspace::relative(&path)?;
    recovery::revisions(&recovery_dir(&app)?, selected, &path)
}
#[tauri::command]
async fn read_revision(path: String, id: String, app: tauri::AppHandle, state: State<'_, Workspace>) -> Result<String, String> {
    let guard = root(&state)?; let selected = guard.as_ref().ok_or("Open a folder first")?;
    workspace::relative(&path)?;
    recovery::read(&recovery_dir(&app)?, selected, &path, &id)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default().manage(Workspace::default()).plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![choose_workspace, list_directory, read_document, write_document, create_document, create_directory, save_draft, list_revisions, read_revision])
        .run(tauri::generate_context!()).expect("Unable to start Kora");
}
