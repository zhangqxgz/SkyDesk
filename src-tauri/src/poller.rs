use std::time::{Duration, SystemTime, UNIX_EPOCH};

use tauri::{AppHandle, Emitter, Manager};
use tokio::time::sleep;

use crate::aircraft::models::{Snapshot, Status};
use crate::aircraft::provider::SkyspotterProvider;
use crate::state::Shared;

fn now_ms() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|duration| duration.as_millis() as i64)
        .unwrap_or(0)
}

pub fn spawn(app: AppHandle) {
    tauri::async_runtime::spawn(async move {
        let Some(managed) = app.try_state::<Shared>() else {
            return;
        };
        let state = managed.inner().clone();
        let mut receiver = state.settings_tx.subscribe();

        loop {
            let settings = receiver.borrow().clone();

            if settings.api_base.trim().is_empty() {
                publish(
                    &app,
                    &state,
                    Status::new("unconfigured").with_message("请先填写后端地址"),
                )
                .await;

                tokio::select! {
                    _ = sleep(Duration::from_secs(2)) => {}
                    _ = receiver.changed() => continue,
                    _ = state.refresh.notified() => continue,
                }
                continue;
            }

            let provider = SkyspotterProvider::new(state.client.clone());
            match provider
                .fetch(&settings.api_base, settings.latitude, settings.longitude)
                .await
            {
                Ok(fetched) => {
                    let message = fetched.message;
                    let state_label = if message == "当前区域暂未覆盖" {
                        "no_coverage"
                    } else if message == "数据准备中" {
                        "preparing"
                    } else if fetched.stale || fetched.data_age > 90 {
                        "stale"
                    } else {
                        "live"
                    };

                    let snapshot = Snapshot {
                        aircraft: fetched.aircraft,
                        fetched_at: now_ms(),
                        data_age: fetched.data_age,
                        stale: fetched.stale,
                        message: message.clone(),
                        source: "SkySpotter".to_string(),
                    };
                    *state.snapshot.write().await = Some(snapshot.clone());

                    let status = Status {
                        state: state_label.to_string(),
                        message: if message == "success" {
                            None
                        } else {
                            Some(message)
                        },
                        last_success_at: Some(now_ms()),
                        data_age: Some(fetched.data_age),
                    };
                    publish(&app, &state, status).await;
                    let _ = app.emit("skydesk://snapshot", &snapshot);
                }
                Err(error) => {
                    let last_success = state.status.read().await.last_success_at;
                    let recently_online = last_success
                        .map(|timestamp| now_ms() - timestamp < 300_000)
                        .unwrap_or(false);
                    let status = Status {
                        state: if recently_online {
                            "offline".to_string()
                        } else {
                            "error".to_string()
                        },
                        message: Some(error.user_message()),
                        last_success_at: last_success,
                        data_age: None,
                    };
                    publish(&app, &state, status).await;
                }
            }

            let seconds = settings.refresh_seconds.clamp(5, 300);
            tokio::select! {
                _ = sleep(Duration::from_secs(seconds)) => {}
                _ = receiver.changed() => {}
                _ = state.refresh.notified() => {}
            }
        }
    });
}

async fn publish(app: &AppHandle, state: &Shared, status: Status) {
    *state.status.write().await = status.clone();
    let _ = app.emit("skydesk://status", &status);
}
