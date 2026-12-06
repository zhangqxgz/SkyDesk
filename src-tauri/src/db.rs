use std::path::PathBuf;
use std::sync::Mutex;

use rusqlite::{params, Connection};

use crate::aircraft::models::Settings;

pub struct Db {
    conn: Mutex<Connection>,
}

impl Db {
    pub fn open(path: PathBuf) -> Result<Self, rusqlite::Error> {
        let conn = Connection::open(path)?;
        conn.execute_batch(
            "CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            );",
        )?;
        Ok(Self {
            conn: Mutex::new(conn),
        })
    }

    pub fn load_settings(&self) -> Option<Settings> {
        let conn = self.conn.lock().ok()?;
        let mut statement = conn
            .prepare("SELECT value FROM settings WHERE key = 'settings'")
            .ok()?;
        let value: String = statement.query_row([], |row| row.get(0)).ok()?;
        serde_json::from_str(&value).ok()
    }

    pub fn save_settings(&self, settings: &Settings) -> Result<(), String> {
        let conn = self
            .conn
            .lock()
            .map_err(|_| "settings database is unavailable".to_string())?;
        let value = serde_json::to_string(settings).map_err(|error| error.to_string())?;
        conn.execute(
            "INSERT OR REPLACE INTO settings (key, value) VALUES ('settings', ?1)",
            params![value],
        )
        .map_err(|error| error.to_string())?;
        Ok(())
    }
}
