use dark_light::{Mode as SystemTheme, detect as detect_system_theme};
use tauri::utils::config::Color;
use tauri::webview::PageLoadEvent;
use tauri::{AppHandle, Manager as _, Theme, WebviewWindow};

use crate::config::Config;
use crate::core::handle;
use crate::utils::resolve::window_script::build_window_initial_script;
use clash_verge_logging::{Type, logging, logging_error};

pub const MAIN_WINDOW_LABEL: &str = "main";
pub const MINI_WINDOW_LABEL: &str = "mini";

const DARK_BACKGROUND_COLOR: Color = Color(11, 11, 12, 255); // #0B0B0C
const LIGHT_BACKGROUND_COLOR: Color = Color(245, 245, 245, 255); // #F5F5F5
const DARK_BACKGROUND_HEX: &str = "#0B0B0C";
const LIGHT_BACKGROUND_HEX: &str = "#F5F5F5";

// 迷你窗口默认尺寸：足够放下状态卡 + 模式滑杆 + 流量图，同时不占屏幕
const MINI_WIDTH: f64 = 420.0;
const MINI_HEIGHT: f64 = 560.0;
const MINI_MIN_WIDTH: f64 = 380.0;
const MINI_MIN_HEIGHT: f64 = 500.0;

#[cfg(target_os = "linux")]
const MINI_DECORATIONS: bool = false;
#[cfg(not(target_os = "linux"))]
const MINI_DECORATIONS: bool = true;

/// 启动时创建迷你窗口（替代主窗口），返回是否创建成功
pub async fn create_startup_window(should_create: bool) -> bool {
    if !should_create {
        return false;
    }

    match build_mini_window().await {
        Ok(_) => {
            logging!(info, Type::Window, "迷你窗口创建成功");
            #[cfg(target_os = "macos")]
            {
                handle::Handle::global().set_activation_policy_regular();
            }
            true
        }
        Err(e) => {
            logging!(error, Type::Window, "迷你窗口创建失败: {}", e);
            false
        }
    }
}

/// 创建（或复用）迷你窗口
pub async fn build_mini_window() -> Result<WebviewWindow, String> {
    let app_handle = handle::Handle::app_handle();

    if let Some(window) = app_handle.get_webview_window(MINI_WINDOW_LABEL) {
        logging!(info, Type::Window, "迷你窗口已存在，直接复用");
        return Ok(window);
    }

    let config = Config::verge().await;
    let latest = config.latest_arc();
    let initial_theme_mode = match latest.theme_mode.as_deref() {
        Some("dark") => "dark",
        Some("light") => "light",
        _ => "system",
    };

    let resolved_theme = match initial_theme_mode {
        "dark" => Some(Theme::Dark),
        "light" => Some(Theme::Light),
        _ => None,
    };

    let prefers_dark_background = match resolved_theme {
        Some(Theme::Dark) => true,
        Some(Theme::Light) => false,
        _ => !matches!(detect_system_theme().ok(), Some(SystemTheme::Light)),
    };

    let background_color = if prefers_dark_background {
        DARK_BACKGROUND_COLOR
    } else {
        LIGHT_BACKGROUND_COLOR
    };

    let initial_script = build_window_initial_script(
        initial_theme_mode,
        DARK_BACKGROUND_HEX,
        LIGHT_BACKGROUND_HEX,
    );

    let mut builder = tauri::WebviewWindowBuilder::new(
        app_handle,
        MINI_WINDOW_LABEL,
        tauri::WebviewUrl::App("/mini".into()),
    )
    .title("Mini Klash")
    .center()
    .decorations(MINI_DECORATIONS)
    .fullscreen(false)
    .inner_size(MINI_WIDTH, MINI_HEIGHT)
    .min_inner_size(MINI_MIN_WIDTH, MINI_MIN_HEIGHT)
    .resizable(true)
    .visible(false) // 等页面加载完成后再展示，避免启动白屏
    .initialization_script(&initial_script)
    .general_autofill_enabled(false)
    .on_page_load(move |window, payload| {
        if payload.event() != PageLoadEvent::Finished {
            return;
        }

        logging_error!(Type::Window, window.show());
        logging_error!(Type::Window, window.set_focus());
    });

    if let Some(theme) = resolved_theme {
        builder = builder.theme(Some(theme));
    }

    builder = builder.background_color(background_color);

    match builder.build() {
        Ok(window) => {
            logging_error!(Type::Window, window.set_background_color(Some(background_color)));
            Ok(window)
        }
        Err(e) => Err(e.to_string()),
    }
}

/// 关闭迷你窗口（不存在时静默忽略）
pub fn close_mini_window() {
    let app_handle = handle::Handle::app_handle();
    if let Some(window) = app_handle.get_webview_window(MINI_WINDOW_LABEL) {
        let _ = window.destroy();
        logging!(info, Type::Window, "迷你窗口已关闭");
    }
}

/// 迷你窗口的关闭请求（自绘按钮与系统边框按钮都会走这里）：
/// 隐藏到托盘而不是退出应用，托盘仍可唤起主窗口。
pub fn handle_mini_window_close(event: &tauri::WindowEvent) {
    if handle::Handle::global().is_exiting() {
        return;
    }

    if let tauri::WindowEvent::CloseRequested { api, .. } = event {
        api.prevent_close();

        if let Some(window) = handle::Handle::app_handle().get_webview_window(MINI_WINDOW_LABEL) {
            let _ = window.hide();
            logging!(info, Type::Window, "迷你窗口已隐藏到托盘");
        }
    }
}

/// 隐藏迷你窗口到托盘（自绘关闭按钮走这里，不依赖窗口 ACL）
#[tauri::command]
#[specta::specta]
pub async fn minclash_hide_mini_window(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window(MINI_WINDOW_LABEL) {
        window.hide().map_err(|e| e.to_string())?;
        logging!(info, Type::Window, "迷你窗口已隐藏到托盘");
    }

    Ok(())
}

/// 迷你 -> 完整 UI：先确保主窗口存在，再销毁迷你窗口
#[tauri::command]
#[specta::specta]
pub async fn minclash_open_main_window(app: AppHandle, route: Option<String>) -> Result<(), String> {
    let route = route
        .filter(|item| item.starts_with('/'))
        .unwrap_or_else(|| "/".to_string());

    if let Some(window) = app.get_webview_window(MAIN_WINDOW_LABEL) {
        let _ = window.show();
        let _ = window.set_focus();
    } else {
        crate::utils::resolve::window::build_new_window_at(Some(&route)).await?;
    }

    if let Some(window) = app.get_webview_window(MINI_WINDOW_LABEL) {
        let _ = window.destroy();
        logging!(info, Type::Window, "已切换到完整 UI 窗口");
    }

    Ok(())
}

/// 完整 UI -> 迷你：先确保迷你窗口存在，再销毁主窗口释放内存
#[tauri::command]
#[specta::specta]
pub async fn minclash_open_mini_window(app: AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window(MINI_WINDOW_LABEL) {
        let _ = window.show();
        let _ = window.set_focus();
    } else {
        build_mini_window().await?;
    }

    if let Some(window) = app.get_webview_window(MAIN_WINDOW_LABEL) {
        let _ = window.destroy();
        logging!(info, Type::Window, "已切换回迷你窗口");
    }

    Ok(())
}
