mod aircraft;
mod commands;
mod db;
mod poller;
mod state;
mod tray;

use std::sync::atomic::Ordering;

use tauri::{Manager, WindowEvent};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt};
use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

pub fn run() {
    tracing_subscriber::fmt()
        .with_env_filter(
            tracing_subscriber::EnvFilter::try_from_default_env()
                .unwrap_or_else(|_| "skydesk=info,tauri=warn".into()),
        )
        .init();

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            Some(vec!["--hidden"]),
        ))
        .plugin(
            tauri_plugin_window_state::Builder::default()
                .with_state_flags(
                    tauri_plugin_window_state::StateFlags::SIZE
                        | tauri_plugin_window_state::StateFlags::POSITION,
                )
                .build(),
        )
        .plugin(
            tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, _shortcut, event| {
                    if event.state == ShortcutState::Pressed {
                        tray::toggle_main_window(app);
                    }
                })
                .build(),
        )
        .setup(|app| {
            let handle = app.handle().clone();
            let (shared, settings) = state::SharedState::new(&handle)?;
            app.manage(shared);
            commands::apply_window_settings(&handle, &settings);

            if let Err(error) = tray::setup(&handle, settings.always_on_top) {
                tracing::warn!("tray unavailable, falling back to a taskbar window: {error}");
                if let Some(window) = handle.get_webview_window("main") {
                    let _ = window.set_skip_taskbar(false);
                }
                if let Some(shared) = handle.try_state::<state::Shared>() {
                    if let Ok(mut current) = shared.settings.try_write() {
                        current.minimize_to_tray = false;
                        current.skip_taskbar = false;
                    }
                }
            }

            if let Err(error) = handle
                .global_shortcut()
                .register("CommandOrControl+Shift+R")
            {
                tracing::warn!("global shortcut unavailable: {error}");
            }

            if settings.start_on_startup {
                if let Err(error) = handle.autolaunch().enable() {
                    tracing::warn!("failed to enable autostart: {error}");
                }
            } else if let Err(error) = handle.autolaunch().disable() {
                tracing::warn!("failed to disable autostart: {error}");
            }

            if std::env::args().any(|argument| argument == "--hidden") {
                tray::hide_main_window(&handle);
            }

            poller::spawn(handle);
            tracing::info!("SkyDesk started");
            Ok(())
        })
        .on_window_event(|window, event| {
            if let WindowEvent::CloseRequested { api, .. } = event {
                let app = window.app_handle();
                let shared = app.state::<state::Shared>();
                let quitting = shared.quitting.load(Ordering::SeqCst);
                if !quitting {
                    let minimize_to_tray = shared
                        .settings
                        .try_read()
                        .map(|settings| settings.minimize_to_tray)
                        .unwrap_or(true);
                    if minimize_to_tray {
                        api.prevent_close();
                        let _ = window.hide();
                    }
                }
            }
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
