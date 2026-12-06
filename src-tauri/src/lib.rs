mod aircraft;
mod commands;
mod db;
mod poller;
mod state;

use tauri::Manager;

pub fn run() {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "skydesk=info,tauri=warn".into()),
        )
        .init();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .setup(|app| {
            let handle = app.handle().clone();
            let (state, settings) = state::SharedState::new(&handle)?;
            commands::apply_window_settings(&handle, &settings);
            app.manage(state);
            poller::spawn(handle);
            tracing::info!("SkyDesk started");
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::get_settings,
            commands::save_settings,
            commands::test_connection,
            commands::get_snapshot,
            commands::get_status,
            commands::refresh_now,
            commands::minimize_window,
            commands::close_window,
            commands::toggle_always_on_top,
        ])
        .run(tauri::generate_context!())
        .expect("error while running SkyDesk");
}
