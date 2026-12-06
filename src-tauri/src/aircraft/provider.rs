use serde::Deserialize;
use url::Url;

use super::models::Aircraft;

#[derive(Debug, thiserror::Error)]
pub enum ProviderError {
    #[error("请求超时")]
    Timeout,
    #[error("网络连接失败")]
    Network,
    #[error("HTTP {0}")]
    Http(u16),
    #[error("响应解析失败")]
    Parse,
    #[error("地址无效")]
    InvalidBaseUrl,
    #[error("服务返回错误 {0}")]
    Service(i32, String),
}

impl ProviderError {
    pub fn user_message(&self) -> String {
        match self {
            Self::Timeout => "请求超时".to_string(),
            Self::Network => "网络连接失败".to_string(),
            Self::Http(429) => "请求过于频繁（429）".to_string(),
            Self::Http(code) => format!("后端返回 HTTP {code}"),
            Self::Parse => "响应格式无法解析".to_string(),
            Self::InvalidBaseUrl => "后端地址无效".to_string(),
            Self::Service(code, message) => {
                if message.is_empty() {
                    format!("后端返回错误 {code}")
                } else {
                    format!("后端返回错误 {code}：{message}")
                }
            }
        }
    }
}

#[derive(Debug, Deserialize)]
struct RawResponse {
    code: i32,
    msg: String,
    #[serde(default)]
    data: Vec<RawFlight>,
    #[serde(default)]
    stale: bool,
    #[serde(rename = "dataAge", default)]
    data_age: i64,
}

#[derive(Debug, Deserialize)]
struct RawFlight {
    ic: String,
    #[serde(rename = "fn", default)]
    callsign: Option<String>,
    #[serde(default)]
    md: Option<String>,
    lt: f64,
    ln: f64,
    #[serde(default)]
    al: Option<f64>,
    #[serde(default)]
    sp: Option<f64>,
    #[serde(default)]
    hd: Option<f64>,
    #[serde(default)]
    ts: Option<i64>,
}

impl RawFlight {
    fn into_aircraft(self) -> Option<Aircraft> {
        if !self.lt.is_finite() || !self.ln.is_finite() {
            return None;
        }
        let callsign = self
            .callsign
            .map(|value| value.trim().to_string())
            .filter(|value| !value.is_empty());
        let model = self
            .md
            .map(|value| value.trim().to_string())
            .filter(|value| !value.is_empty());

        Some(Aircraft {
            icao24: self.ic.to_lowercase(),
            callsign,
            model,
            latitude: self.lt,
            longitude: self.ln,
            altitude_m: self.al,
            ground_speed_mps: self.sp,
            heading_deg: self.hd,
            last_seen: self.ts.unwrap_or(0),
        })
    }
}

pub struct SkyspotterProvider {
    client: reqwest::Client,
}

impl SkyspotterProvider {
    pub fn new(client: reqwest::Client) -> Self {
        Self { client }
    }

    pub async fn fetch(
        &self,
        base: &str,
        latitude: f64,
        longitude: f64,
    ) -> Result<FetchedSnapshot, ProviderError> {
        let url = format!("{}/api/v1/flights/nearby", base.trim_end_matches('/'));
        let response = self
            .client
            .get(url)
            .query(&[("lat", latitude), ("lon", longitude)])
            .send()
            .await
            .map_err(|error| {
                if error.is_timeout() {
                    ProviderError::Timeout
                } else {
                    ProviderError::Network
                }
            })?;

        let status = response.status();
        if !status.is_success() {
            return Err(ProviderError::Http(status.as_u16()));
        }

        let raw: RawResponse = response
            .json()
            .await
            .map_err(|_| ProviderError::Parse)?;

        if raw.code != 200 {
            return Err(ProviderError::Service(raw.code, raw.msg.clone()));
        }

        let aircraft = raw
            .data
            .into_iter()
            .filter_map(RawFlight::into_aircraft)
            .collect();

        Ok(FetchedSnapshot {
            aircraft,
            message: raw.msg,
            stale: raw.stale,
            data_age: raw.data_age,
        })
    }
}

pub struct FetchedSnapshot {
    pub aircraft: Vec<Aircraft>,
    pub message: String,
    pub stale: bool,
    pub data_age: i64,
}

pub fn normalize_base(input: &str) -> Result<String, ProviderError> {
    let raw = input.trim().trim_end_matches('/');
    if raw.is_empty() {
        return Err(ProviderError::InvalidBaseUrl);
    }

    let has_scheme = raw.contains("://");
    if has_scheme && !raw.starts_with("http://") && !raw.starts_with("https://") {
        return Err(ProviderError::InvalidBaseUrl);
    }

    let candidate = if raw.starts_with("http://") || raw.starts_with("https://") {
        raw.to_string()
    } else {
        format!("https://{raw}")
    };

    let mut url = Url::parse(&candidate).map_err(|_| ProviderError::InvalidBaseUrl)?;
    if url.scheme() != "http" && url.scheme() != "https" {
        return Err(ProviderError::InvalidBaseUrl);
    }
    if url.host_str().is_none() {
        return Err(ProviderError::InvalidBaseUrl);
    }
    url.set_query(None);
    url.set_fragment(None);

    Ok(url.as_str().trim_end_matches('/').to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::time::Duration;

    const SAMPLE: &str = r#"{
        "code": 200,
        "msg": "success",
        "data": [
            {
                "ic": "780C2B",
                "fn": "CSN6561 ",
                "md": "Boeing 737-81B",
                "lt": 23.1,
                "ln": 113.3,
                "al": 3210.0,
                "sp": 221.0,
                "hd": 268.0,
                "ts": 1800000000
            }
        ],
        "stale": false,
        "dataAge": 12
    }"#;

    #[test]
    fn parses_the_contract_payload() {
        let raw: RawResponse = serde_json::from_str(SAMPLE).expect("payload");
        assert_eq!(raw.code, 200);
        assert_eq!(raw.data_age, 12);
        assert_eq!(raw.data.len(), 1);

        let aircraft = raw
            .data
            .into_iter()
            .next()
            .expect("flight")
            .into_aircraft()
            .expect("aircraft");
        assert_eq!(aircraft.icao24, "780c2b");
        assert_eq!(aircraft.callsign.as_deref(), Some("CSN6561"));
        assert_eq!(aircraft.model.as_deref(), Some("Boeing 737-81B"));
        assert_eq!(aircraft.last_seen, 1_800_000_000);
    }

    #[test]
    fn tolerates_missing_optional_fields() {
        let flight: RawFlight = serde_json::from_str(
            r#"{"ic":"abc123","lt":1.0,"ln":2.0}"#,
        )
        .expect("flight");
        let aircraft = flight.into_aircraft().expect("aircraft");
        assert_eq!(aircraft.callsign, None);
        assert_eq!(aircraft.model, None);
        assert_eq!(aircraft.altitude_m, None);
        assert_eq!(aircraft.last_seen, 0);
    }

    #[test]
    fn normalizes_base_urls() {
        assert_eq!(
            normalize_base("example.com").expect("https"),
            "https://example.com"
        );
        assert_eq!(
            normalize_base("http://127.0.0.1:8080/").expect("http"),
            "http://127.0.0.1:8080"
        );
        assert!(normalize_base("ftp://example.com").is_err());
        assert!(normalize_base("   ").is_err());
    }

    /// Optional live check. It only runs when SKYDESK_API_BASE is set in the
    /// environment, so the default test suite stays offline.
    #[tokio::test]
    async fn live_fetch_when_configured() {
        let Ok(base) = std::env::var("SKYDESK_API_BASE") else {
            return;
        };
        if base.trim().is_empty() {
            return;
        }

        let client = reqwest::Client::builder()
            .timeout(Duration::from_secs(15))
            .build()
            .expect("client");
        let fetched = SkyspotterProvider::new(client)
            .fetch(&base, 23.1291, 113.2644)
            .await
            .expect("live fetch");

        println!(
            "live fetch ok: {} aircraft, dataAge={}s, message={}",
            fetched.aircraft.len(),
            fetched.data_age,
            fetched.message
        );
        assert!(!fetched.aircraft.is_empty());
    }
}
