fn main() {
    tauri_build::try_build(
        tauri_build::Attributes::new().app_manifest(
            tauri_build::AppManifest::new().commands(&[
                "choose_workspace", "list_directory", "read_document", "write_document",
                "create_document", "create_directory", "save_draft", "list_revisions", "read_revision",
            ]),
        ),
    ).expect("Unable to prepare Tauri application");
}
