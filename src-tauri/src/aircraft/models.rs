use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase", default)]
pub struct Settings {
    pub api_base: String,
    pub latitude: f64,
    pub longitude: f64,
    pub radius_km: f64,
    pub refresh_seconds: u64,
    pub language: String,
    pub theme: String,
    pub always_on_top: bool,
    pub skip_taskbar: bool,
    pub minimize_to_tray: bool,
    pub start_on_startup: bool,
}

impl Default for Settings {
    fn default() -> Self {
        Self {
            api_base: String::new(),
            latitude: 23.1291,
            longitude: 113.2644,
            radius_km: 20.0,
            refresh_seconds: 10,
            language: "zh-CN".to_string(),
            theme: "dark".to_string(),
            always_on_top: true,
            skip_taskbar: true,
            minimize_to_tray: true,
            start_on_startup: false,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Aircraft {
    pub icao24: String,
    pub callsign: Option<String>,
    pub model: Option<String>,
    pub latitude: f64,
    pub longitude: f64,
    pub altitude_m: Option<f64>,
    pub ground_speed_mps: Option<f64>,
    pub heading_deg: Option<f64>,
    /// Unix seconds, from the backend `ts` field.
    pub last_seen: i64,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Snapshot {
    pub aircraft: Vec<Aircraft>,
    /// Unix milliseconds when SkyDesk received the snapshot.
    pub fetched_at: i64,
    /// Backend snapshot age in seconds.
    pub data_age: i64,
    pub stale: bool,
    pub message: String,
    pub source: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Status {
    pub state: String,
    pub message: Option<String>,
    pub last_success_at: Option<i64>,
    pub data_age: Option<i64>,
}

impl Status {
    pub fn new(state: &str) -> Self {
        Self {
            state: state.to_string(),
            message: None,
            last_success_at: None,
            data_age: None,
        }
    }

    pub fn with_message(mut self, message: impl Into<String>) -> Self {
        self.message = Some(message.into());
        self
    }
}

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct TestResult {
    pub ok: bool,
    pub message: String,
    pub aircraft_count: usize,
    pub data_age: i64,
    pub stale: bool,
}
