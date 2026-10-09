fn main() {
    tauri_build::try_build(tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "choose_workspace",
            "list_directory",
            "read_document",
            "write_document",
            "create_document",
            "create_directory",
            "save_draft",
            "list_revisions",
            "read_revision",
            "recent_workspaces",
            "reopen_workspace",
            "forget_workspace",
            "export_document_copy",
            "rename_document",
        ]),
    ))
    .expect("Unable to prepare Tauri application");
}
