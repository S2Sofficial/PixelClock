use serde::{Deserialize, Serialize};
use std::sync::Mutex;
use tauri::{
    menu::{CheckMenuItem, CheckMenuItemBuilder, MenuBuilder, MenuItemBuilder},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
    AppHandle, Emitter, Manager, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindow,
    WebviewWindowBuilder, Wry,
};
use tauri_plugin_autostart::{MacosLauncher, ManagerExt as AutostartExt};
use tauri_plugin_global_shortcut::{Code, GlobalShortcutExt, Modifiers, Shortcut, ShortcutState};
use tauri_plugin_store::StoreExt;

const SETTINGS_FILE: &str = "settings.json";
const FORECAST_FILE: &str = "forecast.json";
const SETTINGS_KEY: &str = "pixelWeatherSettings";

#[cfg(target_os = "macos")]
const CLICK_THROUGH_LABEL: &str = "Click-through (Ctrl+Opt+W)";
#[cfg(not(target_os = "macos"))]
const CLICK_THROUGH_LABEL: &str = "Click-through (Ctrl+Alt+W)";

#[cfg(target_os = "macos")]
const HIDE_MENU_LABEL: &str = "Hide to Menu Bar";
#[cfg(not(target_os = "macos"))]
const HIDE_MENU_LABEL: &str = "Hide to Tray";

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DesktopBounds {
    pub x: i32,
    pub y: i32,
    pub width: u32,
    pub height: u32,
    #[serde(default = "default_scale")]
    pub scale_factor: f64,
    #[serde(default)]
    pub monitor_name: Option<String>,
}

fn default_scale() -> f64 {
    1.0
}

#[derive(Debug, Default)]
struct RuntimeState {
    always_on_top: bool,
    lock_position: bool,
    click_through: bool,
}

struct TrayHandles {
    always_on_top: CheckMenuItem<Wry>,
    lock_position: CheckMenuItem<Wry>,
    click_through: CheckMenuItem<Wry>,
    auto_start: CheckMenuItem<Wry>,
}

fn read_settings_json(app: &AppHandle) -> serde_json::Value {
    if let Ok(store) = app.store(SETTINGS_FILE) {
        if let Some(val) = store.get(SETTINGS_KEY) {
            return val;
        }
    }
    serde_json::json!({})
}

fn write_settings_patch(app: &AppHandle, patch: serde_json::Value) {
    if let Ok(store) = app.store(SETTINGS_FILE) {
        let mut current = store.get(SETTINGS_KEY).unwrap_or_else(|| serde_json::json!({}));
        if let (Some(curr_obj), Some(patch_obj)) = (current.as_object_mut(), patch.as_object()) {
            for (k, v) in patch_obj {
                curr_obj.insert(k.clone(), v.clone());
            }
            store.set(SETTINGS_KEY, serde_json::Value::Object(curr_obj.clone()));
            let _ = store.save();
            let _ = app.emit("settings-updated", serde_json::Value::Object(curr_obj.clone()));
        }
    }
}

fn sync_tray_checks(app: &AppHandle) {
    let state = app.state::<Mutex<RuntimeState>>();
    if let Ok(guard) = state.lock() {
        if let Some(handles) = app.try_state::<TrayHandles>() {
            let _ = handles.always_on_top.set_checked(guard.always_on_top);
            let _ = handles.lock_position.set_checked(guard.lock_position);
            let _ = handles.click_through.set_checked(guard.click_through);
            let auto_enabled = app.autolaunch().is_enabled().unwrap_or(false);
            let _ = handles.auto_start.set_checked(auto_enabled);
        }
    };
}

fn safe_work_area(m: &tauri::Monitor) -> (i32, i32, u32, u32) {
    let work = m.work_area();
    let full_pos = m.position();

    #[cfg(target_os = "macos")]
    let min_top = if work.position.y <= full_pos.y {
        full_pos.y + (32.0 * m.scale_factor()).round() as i32
    } else {
        work.position.y
    };

    #[cfg(not(target_os = "macos"))]
    let min_top = work.position.y.max(full_pos.y);

    let extra_top = (min_top - work.position.y).max(0) as u32;
    let usable_h = work.size.height.saturating_sub(extra_top).max(200);
    (work.position.x, min_top, work.size.width, usable_h)
}

fn clamp_bounds_to_monitors(app: &AppHandle, bounds: &DesktopBounds) -> (i32, i32, u32, u32) {
    let saved_scale = if bounds.scale_factor.is_finite() && bounds.scale_factor > 0.2 {
        bounds.scale_factor
    } else {
        1.0
    };

    if let Ok(monitors) = app.available_monitors() {
        let probe_w = bounds.width.clamp(160, 1400);
        let probe_h = bounds.height.clamp(160, 1400);
        // Check whether the window center intersects any active monitor.
        let center_x = bounds.x + (probe_w as i32 / 2);
        let center_y = bounds.y + (probe_h as i32 / 2);

        let matched = monitors.iter().find(|m| {
            let pos = m.position();
            let size = m.size();
            let right = pos.x + size.width as i32;
            let bottom = pos.y + size.height as i32;
            center_x >= pos.x && center_x <= right && center_y >= pos.y && center_y <= bottom
        });

        let target_monitor = matched
            .or_else(|| {
                if let Some(ref saved_name) = bounds.monitor_name {
                    monitors.iter().find(|m| m.name().map(|s| s.as_str()) == Some(saved_name.as_str()))
                } else {
                    None
                }
            })
            .cloned()
            .or_else(|| app.primary_monitor().ok().flatten());

        if let Some(m) = target_monitor {
            let scale = m.scale_factor();
            let scale_ratio = scale / saved_scale;
            let scaled_w = (bounds.width as f64 * scale_ratio).round() as u32;
            let scaled_h = (bounds.height as f64 * scale_ratio).round() as u32;
            let min_w = (260.0 * scale).round() as u32;
            let max_w = (560.0 * scale).round() as u32;
            let min_h = (268.0 * scale).round() as u32;
            let max_h = (574.0 * scale).round() as u32;
            let width = scaled_w.clamp(min_w, max_w);
            let height = scaled_h.clamp(min_h, max_h);

            let (min_x, min_y, work_w, work_h) = safe_work_area(&m);
            let max_x = (min_x + work_w as i32 - width as i32).max(min_x);
            let max_y = (min_y + work_h as i32 - height as i32).max(min_y);
            let clamped_x = bounds.x.clamp(min_x, max_x);
            let clamped_y = bounds.y.clamp(min_y, max_y);
            return (clamped_x, clamped_y, width, height);
        }
    }

    let width = bounds.width.clamp(260, 1120);
    let height = bounds.height.clamp(268, 1148);
    (bounds.x.max(0), bounds.y.max(40), width, height)
}

fn default_top_right_position(app: &AppHandle, width: u32) -> (i32, i32) {
    if let Ok(Some(m)) = app.primary_monitor() {
        let scale = m.scale_factor();
        let (min_x, min_y, work_w, _work_h) = safe_work_area(&m);
        let margin = (20.0 * scale).round() as i32;
        let x = min_x + work_w as i32 - width as i32 - margin;
        let y = min_y + margin;
        return (x.max(min_x), y.max(min_y));
    }
    (40, 60)
}

fn apply_main_window_flags(app: &AppHandle, win: &WebviewWindow) {
    let state = app.state::<Mutex<RuntimeState>>();
    if let Ok(guard) = state.lock() {
        let _ = win.set_always_on_top(guard.always_on_top);
        #[cfg(target_os = "macos")]
        let _ = win.set_visible_on_all_workspaces(guard.always_on_top);
        let _ = win.set_resizable(!guard.lock_position);
        let _ = win.set_ignore_cursor_events(guard.click_through);
    };
}

fn toggle_always_on_top_internal(app: &AppHandle, next: Option<bool>) -> bool {
    let updated = {
        let state = app.state::<Mutex<RuntimeState>>();
        let mut guard = state.lock().unwrap();
        guard.always_on_top = next.unwrap_or(!guard.always_on_top);
        guard.always_on_top
    };
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.set_always_on_top(updated);
        #[cfg(target_os = "macos")]
        let _ = win.set_visible_on_all_workspaces(updated);
    }
    write_settings_patch(app, serde_json::json!({ "alwaysOnTop": updated }));
    sync_tray_checks(app);
    updated
}

fn toggle_lock_position_internal(app: &AppHandle, next: Option<bool>) -> bool {
    let updated = {
        let state = app.state::<Mutex<RuntimeState>>();
        let mut guard = state.lock().unwrap();
        guard.lock_position = next.unwrap_or(!guard.lock_position);
        guard.lock_position
    };
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.set_resizable(!updated);
    }
    write_settings_patch(app, serde_json::json!({ "lockPosition": updated }));
    sync_tray_checks(app);
    updated
}

fn toggle_click_through_internal(app: &AppHandle, next: Option<bool>) -> bool {
    let updated = {
        let state = app.state::<Mutex<RuntimeState>>();
        let mut guard = state.lock().unwrap();
        guard.click_through = next.unwrap_or(!guard.click_through);
        guard.click_through
    };
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.set_ignore_cursor_events(updated);
    }
    write_settings_patch(app, serde_json::json!({ "clickThrough": updated }));
    sync_tray_checks(app);
    let _ = app.emit("click-through-toggled", updated);
    updated
}

fn reset_widget_position_internal(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let scale = win
            .current_monitor()
            .ok()
            .flatten()
            .map(|m| m.scale_factor())
            .unwrap_or(1.0);
        let width = (356.0 * scale).round() as u32;
        let height = (366.0 * scale).round() as u32;
        let (x, y) = default_top_right_position(app, width);
        let _ = win.set_size(PhysicalSize::new(width, height));
        let _ = win.set_position(PhysicalPosition::new(x, y));
        let _ = win.show();
        let _ = win.set_focus();
    }
    write_settings_patch(app, serde_json::json!({ "savedDesktopBounds": null }));
}

fn open_settings_window_internal(app: &AppHandle) -> Result<(), String> {
    if let Some(existing) = app.get_webview_window("settings") {
        #[cfg(target_os = "macos")]
        {
            let _ = existing.set_visible_on_all_workspaces(true);
        }
        let _ = existing.show();
        let _ = existing.unminimize();
        let _ = existing.set_focus();
        return Ok(());
    }

    let builder = WebviewWindowBuilder::new(
        app,
        "settings",
        WebviewUrl::App("index.html?mode=settings".into()),
    )
    .title("Pixel Weather Settings")
    .inner_size(412.0, 566.0)
    .decorations(false)
    .transparent(true)
    .shadow(false)
    .resizable(false)
    .skip_taskbar(false)
    .always_on_top(true)
    .visible(true)
    .center();

    #[cfg(target_os = "macos")]
    let builder = builder.visible_on_all_workspaces(true);

    let win = builder
        .build()
        .map_err(|e| format!("Failed to create settings window: {e}"))?;

    let _ = win.show();
    let _ = win.set_focus();
    Ok(())
}

fn toggle_main_visibility(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        if win.is_visible().unwrap_or(false) {
            let _ = win.hide();
            let _ = app.emit("widget-hidden", true);
        } else {
            let _ = win.show();
            let _ = win.set_focus();
            let _ = app.emit("widget-hidden", false);
        }
    }
}

#[tauri::command]
fn get_desktop_bounds(app: AppHandle) -> Option<DesktopBounds> {
    let win = app.get_webview_window("main")?;
    let pos = win.outer_position().ok()?;
    let size = win.outer_size().ok()?;
    let monitor = win.current_monitor().ok().flatten();
    let scale_factor = monitor.as_ref().map(|m| m.scale_factor()).unwrap_or(1.0);
    let monitor_name = monitor.and_then(|m| m.name().map(|s| s.to_string()));
    Some(DesktopBounds {
        x: pos.x,
        y: pos.y,
        width: size.width,
        height: size.height,
        scale_factor,
        monitor_name,
    })
}

#[tauri::command]
fn save_desktop_bounds(app: AppHandle) -> Option<DesktopBounds> {
    let bounds = get_desktop_bounds(app.clone())?;
    if let Ok(val) = serde_json::to_value(&bounds) {
        write_settings_patch(&app, serde_json::json!({ "savedDesktopBounds": val }));
    }
    Some(bounds)
}

#[tauri::command]
async fn open_settings_window(app: AppHandle) -> Result<(), String> {
    open_settings_window_internal(&app)
}

#[tauri::command]
fn hide_to_tray(app: AppHandle) {
    if let Some(win) = app.get_webview_window("main") {
        let _ = win.hide();
        let _ = app.emit("widget-hidden", true);
    }
}

#[tauri::command]
fn set_always_on_top(app: AppHandle, value: bool) {
    toggle_always_on_top_internal(&app, Some(value));
}

#[tauri::command]
fn set_lock_position(app: AppHandle, value: bool) {
    toggle_lock_position_internal(&app, Some(value));
}

#[tauri::command]
fn set_click_through(app: AppHandle, value: bool) {
    toggle_click_through_internal(&app, Some(value));
}

#[tauri::command]
fn reset_widget_position(app: AppHandle) {
    reset_widget_position_internal(&app);
}

#[tauri::command]
fn sync_desktop_autostart(app: AppHandle, enabled: bool) -> Result<(), String> {
    let manager = app.autolaunch();
    if enabled {
        manager.enable().map_err(|e| e.to_string())?;
    } else if manager.is_enabled().unwrap_or(false) {
        manager.disable().map_err(|e| e.to_string())?;
    }
    sync_tray_checks(&app);
    Ok(())
}

#[tauri::command]
fn popup_widget_menu(app: AppHandle) -> Result<(), String> {
    let win = app
        .get_webview_window("main")
        .ok_or_else(|| "Main window not found".to_string())?;
    let (aot, locked, ct) = {
        let state = app.state::<Mutex<RuntimeState>>();
        let guard = state.lock().unwrap();
        (guard.always_on_top, guard.lock_position, guard.click_through)
    };

    let ctx_aot = CheckMenuItemBuilder::with_id("ctx_aot", "Always on Top")
        .checked(aot)
        .build(&app)
        .map_err(|e| e.to_string())?;
    let ctx_lock = CheckMenuItemBuilder::with_id("ctx_lock", "Lock Position")
        .checked(locked)
        .build(&app)
        .map_err(|e| e.to_string())?;
    let ctx_ct = CheckMenuItemBuilder::with_id("ctx_ct", CLICK_THROUGH_LABEL)
        .checked(ct)
        .build(&app)
        .map_err(|e| e.to_string())?;
    let ctx_settings = MenuItemBuilder::with_id("ctx_settings", "Settings…")
        .build(&app)
        .map_err(|e| e.to_string())?;
    let ctx_reset = MenuItemBuilder::with_id("ctx_reset", "Reset Position")
        .build(&app)
        .map_err(|e| e.to_string())?;
    let ctx_hide = MenuItemBuilder::with_id("ctx_hide", HIDE_MENU_LABEL)
        .build(&app)
        .map_err(|e| e.to_string())?;
    let ctx_quit = MenuItemBuilder::with_id("ctx_quit", "Quit")
        .build(&app)
        .map_err(|e| e.to_string())?;

    let menu = MenuBuilder::new(&app)
        .items(&[
            &ctx_aot,
            &ctx_lock,
            &ctx_ct,
        ])
        .separator()
        .items(&[&ctx_settings, &ctx_reset, &ctx_hide])
        .separator()
        .item(&ctx_quit)
        .build()
        .map_err(|e| e.to_string())?;

    win.popup_menu(&menu).map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
fn wipe_local_data(app: AppHandle) -> Result<(), String> {
    if app.autolaunch().is_enabled().unwrap_or(false) {
        let _ = app.autolaunch().disable();
    }
    if let Ok(store) = app.store(SETTINGS_FILE) {
        store.clear();
        let _ = store.save();
    }
    if let Ok(store) = app.store(FORECAST_FILE) {
        store.clear();
        let _ = store.save();
    }
    if let Ok(dir) = app.path().app_data_dir() {
        let _ = std::fs::remove_file(dir.join(SETTINGS_FILE));
        let _ = std::fs::remove_file(dir.join(FORECAST_FILE));
    }
    {
        let state = app.state::<Mutex<RuntimeState>>();
        let mut guard = state.lock().unwrap();
        guard.always_on_top = false;
        guard.lock_position = false;
        guard.click_through = false;
    }
    if let Some(win) = app.get_webview_window("main") {
        apply_main_window_flags(&app, &win);
    }
    sync_tray_checks(&app);
    let _ = app.emit("local-data-wiped", true);
    Ok(())
}

fn handle_menu_action(app: &AppHandle, id: &str) {
    match id {
        "tray_toggle" => toggle_main_visibility(app),
        "tray_aot" | "ctx_aot" => {
            toggle_always_on_top_internal(app, None);
        }
        "tray_lock" | "ctx_lock" => {
            toggle_lock_position_internal(app, None);
        }
        "tray_ct" | "ctx_ct" => {
            toggle_click_through_internal(app, None);
        }
        "tray_autostart" => {
            let next = !app.autolaunch().is_enabled().unwrap_or(false);
            let _ = sync_desktop_autostart(app.clone(), next);
            write_settings_patch(app, serde_json::json!({ "autoStart": next }));
        }
        "tray_settings" | "ctx_settings" => {
            let handle = app.clone();
            tauri::async_runtime::spawn(async move {
                let _ = open_settings_window_internal(&handle);
            });
        }
        "tray_reset" | "ctx_reset" => reset_widget_position_internal(app),
        "ctx_hide" => {
            if let Some(win) = app.get_webview_window("main") {
                let _ = win.hide();
                let _ = app.emit("widget-hidden", true);
            }
        }
        "tray_quit" | "ctx_quit" => app.exit(0),
        _ => {}
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_single_instance::init(|app, _args, _cwd| {
            if let Some(win) = app.get_webview_window("main") {
                let _ = win.show();
                let _ = win.unminimize();
                let _ = win.set_focus();
                let _ = app.emit("widget-hidden", false);
            }
        }))
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .plugin(tauri_plugin_autostart::init(
            MacosLauncher::LaunchAgent,
            None,
        ))
        .manage(Mutex::new(RuntimeState::default()))
        .invoke_handler(tauri::generate_handler![
            get_desktop_bounds,
            save_desktop_bounds,
            open_settings_window,
            hide_to_tray,
            set_always_on_top,
            set_lock_position,
            set_click_through,
            reset_widget_position,
            sync_desktop_autostart,
            popup_widget_menu,
            wipe_local_data,
        ])
        .setup(|app| {
            #[cfg(target_os = "macos")]
            {
                let _ = app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            }
            let handle = app.handle();
            let raw_settings = read_settings_json(handle);

            let always_on_top = raw_settings
                .get("alwaysOnTop")
                .and_then(|v| v.as_bool())
                .unwrap_or(false);
            let lock_position = raw_settings
                .get("lockPosition")
                .and_then(|v| v.as_bool())
                .unwrap_or(false);
            let click_through = raw_settings
                .get("clickThrough")
                .and_then(|v| v.as_bool())
                .unwrap_or(false);

            {
                let state = handle.state::<Mutex<RuntimeState>>();
                let mut guard = state.lock().unwrap();
                guard.always_on_top = always_on_top;
                guard.lock_position = lock_position;
                guard.click_through = click_through;
            }

            // Restore saved bounds safely on valid monitors, then reveal window cleanly.
            if let Some(win) = handle.get_webview_window("main") {
                if let Some(saved_val) = raw_settings.get("savedDesktopBounds") {
                    if let Ok(bounds) = serde_json::from_value::<DesktopBounds>(saved_val.clone()) {
                        let (x, y, w, h) = clamp_bounds_to_monitors(handle, &bounds);
                        let _ = win.set_size(PhysicalSize::new(w, h));
                        let _ = win.set_position(PhysicalPosition::new(x, y));
                    } else {
                        let scale = win
                            .current_monitor()
                            .ok()
                            .flatten()
                            .map(|m| m.scale_factor())
                            .unwrap_or(1.0);
                        let w = (356.0 * scale).round() as u32;
                        let h = (366.0 * scale).round() as u32;
                        let (x, y) = default_top_right_position(handle, w);
                        let _ = win.set_size(PhysicalSize::new(w, h));
                        let _ = win.set_position(PhysicalPosition::new(x, y));
                    }
                } else {
                    let scale = win
                        .current_monitor()
                        .ok()
                        .flatten()
                        .map(|m| m.scale_factor())
                        .unwrap_or(1.0);
                    let w = (356.0 * scale).round() as u32;
                    let h = (366.0 * scale).round() as u32;
                    let (x, y) = default_top_right_position(handle, w);
                    let _ = win.set_size(PhysicalSize::new(w, h));
                    let _ = win.set_position(PhysicalPosition::new(x, y));
                }

                apply_main_window_flags(handle, &win);
                let _ = win.show();
            }

            // Global shortcut Ctrl+Alt+W toggles click-through safely from anywhere (non-fatal if taken).
            let shortcut = Shortcut::new(Some(Modifiers::CONTROL | Modifiers::ALT), Code::KeyW);
            let gs_plugin = tauri_plugin_global_shortcut::Builder::new()
                .with_handler(|app, triggered, event| {
                    if event.state == ShortcutState::Pressed
                        && triggered.matches(Modifiers::CONTROL | Modifiers::ALT, Code::KeyW)
                    {
                        toggle_click_through_internal(app, None);
                    }
                })
                .build();
            if handle.plugin(gs_plugin).is_ok() {
                let _ = handle.global_shortcut().register(shortcut);
            }

            // System Tray icon & menu
            let tray_toggle = MenuItemBuilder::with_id("tray_toggle", "Show / Hide Widget").build(app)?;
            let tray_aot = CheckMenuItemBuilder::with_id("tray_aot", "Always on Top")
                .checked(always_on_top)
                .build(app)?;
            let tray_lock = CheckMenuItemBuilder::with_id("tray_lock", "Lock Position")
                .checked(lock_position)
                .build(app)?;
            let tray_ct = CheckMenuItemBuilder::with_id("tray_ct", CLICK_THROUGH_LABEL)
                .checked(click_through)
                .build(app)?;
            let auto_enabled = handle.autolaunch().is_enabled().unwrap_or(false);
            let tray_autostart = CheckMenuItemBuilder::with_id("tray_autostart", "Auto-start on Login")
                .checked(auto_enabled)
                .build(app)?;
            let tray_settings = MenuItemBuilder::with_id("tray_settings", "Open Settings…").build(app)?;
            let tray_reset = MenuItemBuilder::with_id("tray_reset", "Reset Position").build(app)?;
            let tray_quit = MenuItemBuilder::with_id("tray_quit", "Quit").build(app)?;

            let tray_menu = MenuBuilder::new(app)
                .item(&tray_toggle)
                .separator()
                .items(&[&tray_aot, &tray_lock, &tray_ct, &tray_autostart])
                .separator()
                .items(&[&tray_settings, &tray_reset])
                .separator()
                .item(&tray_quit)
                .build()?;

            app.manage(TrayHandles {
                always_on_top: tray_aot,
                lock_position: tray_lock,
                click_through: tray_ct,
                auto_start: tray_autostart,
            });

            #[cfg(target_os = "macos")]
            let tray_bytes: &[u8] = include_bytes!("../icons/tray-template@2x.png");
            #[cfg(not(target_os = "macos"))]
            let tray_bytes: &[u8] = include_bytes!("../icons/32x32.png");
            let tray_image = tauri::image::Image::from_bytes(tray_bytes)?;

            let tray_builder = TrayIconBuilder::with_id("main-tray")
                .icon(tray_image)
                .tooltip("Pixel Weather Clock")
                .menu(&tray_menu)
                .show_menu_on_left_click(false)
                .on_tray_icon_event(|tray, event| {
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        toggle_main_visibility(tray.app_handle());
                    }
                });

            #[cfg(target_os = "macos")]
            let tray_builder = tray_builder.icon_as_template(true);

            tray_builder.build(app)?;

            Ok(())
        })
        .on_menu_event(|app, event| {
            handle_menu_action(app, event.id().as_ref());
        })
        .run(tauri::generate_context!())
        .expect("error while running Pixel Weather Clock");
}
