use std::sync::atomic::Ordering;

use tauri::menu::{
    CheckMenuItem, CheckMenuItemBuilder, MenuBuilder, MenuItemBuilder, PredefinedMenuItem,
};
use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};
use tauri::{AppHandle, Emitter, Manager, Wry};

use crate::commands;
use crate::state::Shared;

pub struct TrayState {
    pub pin: CheckMenuItem<Wry>,
}

pub fn setup(app: &AppHandle, always_on_top: bool) -> tauri::Result<()> {
    let show = MenuItemBuilder::with_id("show", "显示 SkyDesk").build(app)?;
    let hide = MenuItemBuilder::with_id("hide", "隐藏窗口").build(app)?;
    let pin = CheckMenuItemBuilder::with_id("pin", "窗口置顶")
        .checked(always_on_top)
        .build(app)?;
    let settings = MenuItemBuilder::with_id("settings", "设置…").build(app)?;
    let quit = MenuItemBuilder::with_id("quit", "退出 SkyDesk").build(app)?;
    let separator_one = PredefinedMenuItem::separator(app)?;
    let separator_two = PredefinedMenuItem::separator(app)?;

    let menu = MenuBuilder::new(app)
        .items(&[
            &show,
            &hide,
            &separator_one,
            &pin,
            &settings,
            &separator_two,
            &quit,
        ])
        .build()?;

    let icon = tauri::image::Image::from_bytes(include_bytes!("../icons/128x128.png"))?;

    let builder = TrayIconBuilder::with_id("main")
        .icon(icon)
        .menu(&menu)
        .tooltip("SkyDesk");

    // On Windows a left click toggles the window and a right click opens the
    // menu. Linux app indicators normally open the menu on left click.
    #[cfg(target_os = "linux")]
    let builder = builder.show_menu_on_left_click(true);
    #[cfg(not(target_os = "linux"))]
    let builder = builder.show_menu_on_left_click(false);

    builder
        .on_menu_event(|app, event| match event.id().as_ref() {
            "show" => show_main_window(app),
            "hide" => hide_main_window(app),
            "pin" => {
                let app = app.clone();
                let pin = app.state::<TrayState>().pin.clone();
                tauri::async_runtime::spawn(async move {
                    match commands::toggle_always_on_top_impl(&app).await {
                        Ok(checked) => {
                            let _ = pin.set_checked(checked);
                        }
                        Err(error) => tracing::warn!("tray pin toggle failed: {error}"),
                    }
                });
            }
            "settings" => {
                show_main_window(app);
                let _ = app.emit("skydesk://open-settings", ());
            }
            "quit" => {
                app.state::<Shared>().quitting.store(true, Ordering::SeqCst);
                app.exit(0);
            }
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                ..
            } = event
            {
                toggle_main_window(tray.app_handle());
            }
        })
        .build(app)?;

    app.manage(TrayState { pin });
    Ok(())
}

pub fn show_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.show();
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

pub fn hide_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.hide();
    }
}

pub fn toggle_main_window(app: &AppHandle) {
    if let Some(window) = app.get_webview_window("main") {
        let visible = window.is_visible().unwrap_or(false);
        let minimized = window.is_minimized().unwrap_or(false);
        if visible && !minimized {
            let _ = window.hide();
        } else {
            show_main_window(app);
        }
    }
}
