mod catalog;
mod models;
mod recovery;
mod workspace;

use models::{Entry, FileSnapshot, Revision, WorkspaceInfo};
use std::{fs, io::Write, path::PathBuf};
use tauri::{Manager, State};
use tauri_plugin_dialog::DialogExt;
use workspace::Workspace;

fn root(state: &Workspace) -> Result<std::sync::MutexGuard<'_, Option<PathBuf>>, String> {
    state
        .0
        .lock()
        .map_err(|_| "Workspace lock unavailable".into())
}
fn recovery_dir(app: &tauri::AppHandle) -> Result<PathBuf, String> {
    app.path().app_data_dir().map_err(|e| e.to_string())
}

#[tauri::command]
async fn choose_workspace(
    app: tauri::AppHandle,
    state: State<'_, Workspace>,
) -> Result<Option<WorkspaceInfo>, String> {
    let dialog_app = app.clone();
    let selected = tauri::async_runtime::spawn_blocking(move || {
        dialog_app.dialog().file().blocking_pick_folder()
    })
    .await
    .map_err(|e| e.to_string())?;
    let Some(selected) = selected else {
        return Ok(None);
    };
    let selected = selected
        .into_path()
        .map_err(|e| e.to_string())?
        .canonicalize()
        .map_err(|e| e.to_string())?;
    if !selected.is_dir() {
        return Err("Choose a folder".into());
    }
    let info = catalog::info(&selected);
    catalog::remember(&recovery_dir(&app)?, &selected)?;
    *root(&state)? = Some(selected);
    Ok(Some(info))
}

#[tauri::command]
async fn recent_workspaces(app: tauri::AppHandle) -> Result<Vec<WorkspaceInfo>, String> {
    catalog::list(&recovery_dir(&app)?)
}
#[tauri::command]
async fn reopen_workspace(
    key: String,
    app: tauri::AppHandle,
    state: State<'_, Workspace>,
) -> Result<WorkspaceInfo, String> {
    let base = recovery_dir(&app)?;
    let selected = catalog::find(&base, &key)?;
    catalog::remember(&base, &selected)?;
    let info = catalog::info(&selected);
    *root(&state)? = Some(selected);
    Ok(info)
}
#[tauri::command]
async fn forget_workspace(key: String, app: tauri::AppHandle) -> Result<(), String> {
    catalog::forget(&recovery_dir(&app)?, &key)
}
#[tauri::command]
async fn export_document_copy(
    path: String,
    text: String,
    app: tauri::AppHandle,
) -> Result<bool, String> {
    let name = workspace::relative(&path)?
        .file_name()
        .ok_or("Missing filename")?
        .to_string_lossy()
        .into_owned();
    let target = tauri::async_runtime::spawn_blocking(move || {
        app.dialog()
            .file()
            .set_file_name(&format!(
                "{}-copy.md",
                name.rsplit_once('.').map(|(stem, _)| stem).unwrap_or(&name)
            ))
            .add_filter("Markdown", &["md"])
            .blocking_save_file()
    })
    .await
    .map_err(|e| e.to_string())?;
    let Some(target) = target else {
        return Ok(false);
    };
    let target = target.into_path().map_err(|e| e.to_string())?;
    let mut temp = tempfile::NamedTempFile::new_in(target.parent().ok_or("Missing parent")?)
        .map_err(|e| e.to_string())?;
    temp.write_all(text.as_bytes())
        .and_then(|_| temp.as_file().sync_all())
        .map_err(|e| e.to_string())?;
    temp.persist(target).map_err(|e| e.to_string())?;
    Ok(true)
}

// Async commands run off the window event handler. The workspace mutex serializes native I/O.
#[tauri::command]
async fn list_directory(path: String, state: State<'_, Workspace>) -> Result<Vec<Entry>, String> {
    let guard = root(&state)?;
    let selected = guard.as_ref().ok_or("Open a folder first")?;
    workspace::list(selected, &path)
}
#[tauri::command]
async fn read_document(path: String, state: State<'_, Workspace>) -> Result<FileSnapshot, String> {
    let guard = root(&state)?;
    let selected = guard.as_ref().ok_or("Open a folder first")?;
    workspace::read(&workspace::document(selected, &path, false)?)
}
#[tauri::command]
async fn write_document(
    path: String,
    text: String,
    expected_version: String,
    app: tauri::AppHandle,
    state: State<'_, Workspace>,
) -> Result<String, String> {
    let guard = root(&state)?;
    let selected = guard.as_ref().ok_or("Open a folder first")?;
    workspace::write(
        selected,
        &recovery_dir(&app)?,
        &path,
        &text,
        &expected_version,
    )
}
#[tauri::command]
async fn create_document(path: String, state: State<'_, Workspace>) -> Result<(), String> {
    let guard = root(&state)?;
    let selected = guard.as_ref().ok_or("Open a folder first")?;
    let target = workspace::document(selected, &path, true)?;
    fs::OpenOptions::new()
        .create_new(true)
        .write(true)
        .open(target)
        .and_then(|file| file.sync_all())
        .map_err(|e| e.to_string())
}
#[tauri::command]
async fn create_directory(path: String, state: State<'_, Workspace>) -> Result<(), String> {
    let guard = root(&state)?;
    let selected = guard.as_ref().ok_or("Open a folder first")?;
    fs::create_dir(workspace::resolve(selected, &path, true)?).map_err(|e| e.to_string())
}
#[tauri::command]
async fn rename_document(
    path: String,
    destination: String,
    expected_version: String,
    app: tauri::AppHandle,
    state: State<'_, Workspace>,
) -> Result<FileSnapshot, String> {
    let guard = root(&state)?;
    let selected = guard.as_ref().ok_or("Open a folder first")?;
    workspace::rename(
        selected,
        &recovery_dir(&app)?,
        &path,
        &destination,
        &expected_version,
    )
}
#[tauri::command]
async fn save_draft(
    path: String,
    text: String,
    app: tauri::AppHandle,
    state: State<'_, Workspace>,
) -> Result<(), String> {
    let guard = root(&state)?;
    let selected = guard.as_ref().ok_or("Open a folder first")?;
    workspace::relative(&path)?;
    recovery::store(&recovery_dir(&app)?, selected, &path, &text, "draft")
}
#[tauri::command]
async fn list_revisions(
    path: String,
    app: tauri::AppHandle,
    state: State<'_, Workspace>,
) -> Result<Vec<Revision>, String> {
    let guard = root(&state)?;
    let selected = guard.as_ref().ok_or("Open a folder first")?;
    workspace::relative(&path)?;
    recovery::revisions(&recovery_dir(&app)?, selected, &path)
}
#[tauri::command]
async fn read_revision(
    path: String,
    id: String,
    app: tauri::AppHandle,
    state: State<'_, Workspace>,
) -> Result<String, String> {
    let guard = root(&state)?;
    let selected = guard.as_ref().ok_or("Open a folder first")?;
    workspace::relative(&path)?;
    recovery::read(&recovery_dir(&app)?, selected, &path, &id)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(Workspace::default())
        .plugin(tauri_plugin_dialog::init())
        .invoke_handler(tauri::generate_handler![
            choose_workspace,
            recent_workspaces,
            reopen_workspace,
            forget_workspace,
            export_document_copy,
            rename_document,
            list_directory,
            read_document,
            write_document,
            create_document,
            create_directory,
            save_draft,
            list_revisions,
            read_revision
        ])
        .run(tauri::generate_context!())
        .expect("Unable to start Kora");
}
