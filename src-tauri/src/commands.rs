use tauri::{AppHandle, Manager, State};

use crate::aircraft::models::{Settings, Snapshot, Status, TestResult};
use crate::aircraft::provider::{normalize_base, SkyspotterProvider};
use crate::state::Shared;

pub fn apply_window_settings(app: &AppHandle, settings: &Settings) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.set_always_on_top(settings.always_on_top);
        // The tray is introduced in Phase 2. Until then, keep the window in
        // the taskbar so minimizing can never make it unreachable.
        let _ = window.set_skip_taskbar(false);
    }
}

#[tauri::command]
pub async fn get_settings(state: State<'_, Shared>) -> Result<Settings, String> {
    Ok(state.settings.read().await.clone())
}

#[tauri::command]
pub async fn save_settings(
    app: AppHandle,
    state: State<'_, Shared>,
    settings: Settings,
) -> Result<Settings, String> {
    let shared = state.inner().clone();
    let mut next = settings;

    if next.api_base.trim().is_empty() {
        next.api_base.clear();
    } else {
        next.api_base = normalize_base(&next.api_base).map_err(|error| error.user_message())?;
    }

    next.latitude = next.latitude.clamp(-90.0, 90.0);
    next.longitude = next.longitude.clamp(-180.0, 180.0);
    next.radius_km = next.radius_km.clamp(5.0, 100.0);
    next.refresh_seconds = next.refresh_seconds.clamp(5, 300);
    if next.language != "en-US" {
        next.language = "zh-CN".to_string();
    }
    if next.theme != "light" {
        next.theme = "dark".to_string();
    }

    *shared.settings.write().await = next.clone();
    shared.db.save_settings(&next)?;
    let _ = shared.settings_tx.send(next.clone());
    apply_window_settings(&app, &next);

    Ok(next)
}

#[tauri::command]
pub async fn test_connection(
    state: State<'_, Shared>,
    api_base: String,
    latitude: f64,
    longitude: f64,
) -> Result<TestResult, String> {
    let shared = state.inner().clone();
    let base = normalize_base(&api_base).map_err(|error| error.user_message())?;
    let provider = SkyspotterProvider::new(shared.client.clone());

    match provider.fetch(&base, latitude, longitude).await {
        Ok(fetched) => Ok(TestResult {
            ok: true,
            message: fetched.message,
            aircraft_count: fetched.aircraft.len(),
            data_age: fetched.data_age,
            stale: fetched.stale,
        }),
        Err(error) => Ok(TestResult {
            ok: false,
            message: error.user_message(),
            aircraft_count: 0,
            data_age: 0,
            stale: false,
        }),
    }
}

#[tauri::command]
pub async fn get_snapshot(state: State<'_, Shared>) -> Result<Option<Snapshot>, String> {
    Ok(state.snapshot.read().await.clone())
}

#[tauri::command]
pub async fn get_status(state: State<'_, Shared>) -> Result<Status, String> {
    Ok(state.status.read().await.clone())
}

#[tauri::command]
pub async fn refresh_now(state: State<'_, Shared>) -> Result<(), String> {
    state.refresh.notify_one();
    Ok(())
}

#[tauri::command]
pub fn minimize_window(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        window.minimize().map_err(|error| error.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub fn close_window(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window("main") {
        window.close().map_err(|error| error.to_string())?;
    }
    Ok(())
}

#[tauri::command]
pub async fn toggle_always_on_top(
    app: AppHandle,
    state: State<'_, Shared>,
) -> Result<bool, String> {
    let shared = state.inner().clone();
    let mut guard = shared.settings.write().await;
    let next = !guard.always_on_top;
    guard.always_on_top = next;
    let updated = guard.clone();
    drop(guard);

    shared.db.save_settings(&updated)?;
    let _ = shared.settings_tx.send(updated.clone());
    apply_window_settings(&app, &updated);

    Ok(next)
}
