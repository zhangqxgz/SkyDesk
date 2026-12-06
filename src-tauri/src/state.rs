use std::sync::atomic::AtomicBool;
use std::sync::Arc;
use std::time::Duration;

use tauri::{AppHandle, Manager};
use tokio::sync::{watch, Notify, RwLock};

use crate::aircraft::models::{Settings, Snapshot, Status};
use crate::db::Db;

pub struct SharedState {
    pub settings: RwLock<Settings>,
    pub snapshot: RwLock<Option<Snapshot>>,
    pub status: RwLock<Status>,
    pub db: Db,
    pub client: reqwest::Client,
    pub settings_tx: watch::Sender<Settings>,
    pub refresh: Notify,
    pub quitting: AtomicBool,
}

pub type Shared = Arc<SharedState>;

impl SharedState {
    pub fn new(app: &AppHandle) -> Result<(Shared, Settings), Box<dyn std::error::Error>> {
        let directory = app.path().app_data_dir()?;
        std::fs::create_dir_all(&directory)?;

        let db = Db::open(directory.join("skydesk.db"))?;
        let mut settings = db.load_settings().unwrap_or_default();

        // Tray support on Linux depends on the desktop environment. Until it
        // has been verified there, keep the window reachable through the
        // taskbar and the normal close button.
        #[cfg(target_os = "linux")]
        {
            settings.minimize_to_tray = false;
            settings.skip_taskbar = false;
        }

        // Development convenience: a local environment variable can supply the
        // backend address without ever writing it into the repository.
        if let Ok(base) = std::env::var("SKYDESK_API_BASE") {
            let base = base.trim().trim_end_matches('/').to_string();
            if !base.is_empty() {
                settings.api_base = base;
            }
        }

        let (settings_tx, _) = watch::channel(settings.clone());
        let client = reqwest::Client::builder()
            .user_agent("SkyDesk/0.1")
            .timeout(Duration::from_secs(12))
            .build()?;

        let shared = Arc::new(Self {
            settings: RwLock::new(settings.clone()),
            snapshot: RwLock::new(None),
            status: RwLock::new(Status::new("unconfigured")),
            db,
            client,
            settings_tx,
            refresh: Notify::new(),
            quitting: AtomicBool::new(false),
        });

        Ok((shared, settings))
    }
}
