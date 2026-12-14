// dzzspace's native side (Tauri). It does what the Electron main process did:
// terminals (ConPTY through portable-pty), the JSON store, window controls,
// the folder picker and CLI detection. The interface is the same React app,
// talking to this through `window.dzz` (src/renderer/tauri-adapter.ts).

use std::collections::HashMap;
use std::fs;
use std::io::{Read, Write};
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::mpsc::{self, RecvTimeoutError};
use std::sync::{Arc, Mutex};
use std::thread;
use std::time::{Duration, Instant};

use base64::Engine;
use portable_pty::{native_pty_system, ChildKiller, CommandBuilder, MasterPty, PtySize};
use serde_json::Value;
use tauri::window::Color;
use tauri::{AppHandle, Emitter, Manager, RunEvent, State, WebviewUrl, WebviewWindow, WebviewWindowBuilder, WindowEvent};

// Shell integration for Windows PowerShell (same as the Electron build):
//  - OSC 7     reports the working directory after every command
//  - OSC 633;A marks a fresh prompt (the previous command has finished)
//  - OSC 633;E reports the exact command line when Enter is pressed
const POWERSHELL_INIT: &str = r#"
try { [Console]::OutputEncoding = [System.Text.Encoding]::UTF8 } catch {}
function global:prompt {
  $e = [char]27; $b = [char]7
  $loc = $executionContext.SessionState.Path.CurrentLocation
  $osc = ''
  if ($loc.Provider.Name -eq 'FileSystem') { $osc = "$e]7;file://localhost/$($loc.ProviderPath.Replace('\','/'))$b" }
  $path = $loc.Path
  if ($HOME -and $path.StartsWith($HOME, [StringComparison]::OrdinalIgnoreCase)) { $path = '~' + $path.Substring($HOME.Length) }
  $path = $path.Replace('\','/')
  "$osc$e]633;A$b$e[38;2;212;163;115m$path$e[0m $e[38;2;98;97;122m$([char]0x276F)$e[0m "
}
if (Get-Module PSReadLine) {
  Set-PSReadLineKeyHandler -Key Enter -ScriptBlock {
    $line = $null; $cursor = $null
    [Microsoft.PowerShell.PSConsoleReadLine]::GetBufferState([ref]$line, [ref]$cursor)
    [Console]::Write("$([char]27)]633;E;$($line -replace '[\x00-\x1f]', ' ')$([char]7)")
    [Microsoft.PowerShell.PSConsoleReadLine]::AcceptLine()
  }
}
"#;

/// PowerShell's -EncodedCommand wants base64 of UTF-16LE
fn encoded_init() -> String {
    let utf16: Vec<u8> = POWERSHELL_INIT.encode_utf16().flat_map(|u| u.to_le_bytes()).collect();
    base64::engine::general_purpose::STANDARD.encode(utf16)
}

/* ------------------------------- store ------------------------------- */

/// Same folder as the Electron build (%APPDATA%\dzzspace), so workspaces and
/// settings carry over. DZZ_USER_DATA points it elsewhere for testing.
fn user_data_dir() -> PathBuf {
    if let Ok(dir) = std::env::var("DZZ_USER_DATA") {
        if !dir.is_empty() {
            return PathBuf::from(dir);
        }
    }
    dirs::config_dir().unwrap_or_else(|| PathBuf::from(".")).join("dzzspace")
}

fn store_file() -> PathBuf {
    user_data_dir().join("dzzspace-store").join("state.json")
}

fn read_store() -> serde_json::Map<String, Value> {
    fs::read_to_string(store_file())
        .ok()
        .and_then(|s| serde_json::from_str::<Value>(&s).ok())
        .and_then(|v| match v {
            Value::Object(m) => Some(m),
            _ => None,
        })
        .unwrap_or_default()
}

fn write_store(map: &serde_json::Map<String, Value>) -> Result<(), String> {
    let path = store_file();
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir).map_err(|e| e.to_string())?;
    }
    let text = serde_json::to_string_pretty(map).map_err(|e| e.to_string())?;
    // write then swap, so a crash mid-write can't leave a half file
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, text).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &path).map_err(|e| e.to_string())
}

struct StoreLock(Mutex<()>);

#[tauri::command]
fn store_get(lock: State<StoreLock>, key: String) -> Value {
    let _g = lock.0.lock().unwrap();
    read_store().get(&key).cloned().unwrap_or(Value::Null)
}

#[tauri::command]
fn store_set(lock: State<StoreLock>, key: String, value: Value) -> Result<(), String> {
    let _g = lock.0.lock().unwrap();
    let mut map = read_store();
    map.insert(key, value);
    write_store(&map)
}

/* ------------------------------ terminals ---------------------------- */

struct Session {
    master: Box<dyn MasterPty + Send>,
    writer: Box<dyn Write + Send>,
    killer: Box<dyn ChildKiller + Send + Sync>,
    cwd: String,
    started: Arc<AtomicBool>,
}

#[derive(Default)]
struct Terminals {
    sessions: Mutex<HashMap<String, Session>>,
    next: AtomicU64,
}

/// Turns raw bytes into text, keeping a multi-byte character that was cut
/// off at the end of a chunk for the next one (box-drawing characters would
/// otherwise come out as garbage).
fn take_utf8(buf: &mut Vec<u8>) -> String {
    let mut out = String::with_capacity(buf.len());
    let mut start = 0;
    while start < buf.len() {
        match std::str::from_utf8(&buf[start..]) {
            Ok(s) => {
                out.push_str(s);
                start = buf.len();
            }
            Err(e) => {
                let good = start + e.valid_up_to();
                out.push_str(std::str::from_utf8(&buf[start..good]).unwrap_or_default());
                match e.error_len() {
                    Some(n) => {
                        out.push('\u{FFFD}');
                        start = good + n;
                    }
                    None => {
                        start = good;
                        break;
                    }
                }
            }
        }
    }
    buf.drain(..start);
    out
}

fn is_dir(p: &str) -> bool {
    Path::new(p).is_dir()
}

fn home() -> String {
    std::env::var("USERPROFILE")
        .ok()
        .or_else(|| dirs::home_dir().map(|p| p.to_string_lossy().into_owned()))
        .unwrap_or_else(|| "C:\\".into())
}

#[tauri::command]
fn pty_create(app: AppHandle, terms: State<Terminals>, cwd: Option<String>, cols: Option<u16>, rows: Option<u16>) -> Result<String, String> {
    let id = format!("term-{}", terms.next.fetch_add(1, Ordering::Relaxed) + 1);
    // a workspace folder that was moved or deleted must not leave a dead pane
    let cwd = cwd.filter(|c| !c.is_empty() && is_dir(c)).unwrap_or_else(home);
    let size = PtySize { cols: cols.unwrap_or(120).max(2), rows: rows.unwrap_or(30).max(2), pixel_width: 0, pixel_height: 0 };

    let pair = native_pty_system().openpty(size).map_err(|e| e.to_string())?;
    let mut cmd = CommandBuilder::new("powershell.exe");
    cmd.args(["-NoLogo", "-NoProfile", "-NoExit", "-EncodedCommand", &encoded_init()]);
    cmd.cwd(&cwd);
    cmd.env("COLORTERM", "truecolor");
    cmd.env("TERM_PROGRAM", "dzzspace");
    cmd.env("TERM_PROGRAM_VERSION", app.package_info().version.to_string());

    let mut child = pair.slave.spawn_command(cmd).map_err(|e| e.to_string())?;
    drop(pair.slave);
    let mut reader = pair.master.try_clone_reader().map_err(|e| e.to_string())?;
    let writer = pair.master.take_writer().map_err(|e| e.to_string())?;
    let killer = child.clone_killer();
    let started = Arc::new(AtomicBool::new(false));

    // reader: raw bytes off the console
    let (tx, rx) = mpsc::channel::<Vec<u8>>();
    thread::spawn(move || {
        let mut buf = vec![0u8; 64 * 1024];
        loop {
            match reader.read(&mut buf) {
                Ok(0) | Err(_) => break,
                Ok(n) => {
                    if tx.send(buf[..n].to_vec()).is_err() {
                        break;
                    }
                }
            }
        }
    });

    // waiter: when the shell ends, close its console so the reader finishes
    let (exit_tx, exit_rx) = mpsc::channel::<i32>();
    {
        let app = app.clone();
        let id = id.clone();
        thread::spawn(move || {
            let code = child.wait().map(|s| s.exit_code() as i32).unwrap_or(0);
            let _ = exit_tx.send(code);
            thread::sleep(Duration::from_millis(150));
            app.state::<Terminals>().sessions.lock().unwrap().remove(&id);
        });
    }

    // emitter: output is coalesced for ~4ms (like the Electron build) so a
    // streaming agent sends a few large messages instead of thousands of tiny
    // ones; nothing goes out until the pane has started listening
    {
        let app = app.clone();
        let id = id.clone();
        let started = started.clone();
        thread::spawn(move || {
            let data_event = format!("pty:data:{id}");
            let mut pending: Vec<u8> = Vec::new();
            let mut first: Option<Instant> = None;
            let flush = |pending: &mut Vec<u8>| {
                let text = take_utf8(pending);
                if !text.is_empty() {
                    let _ = app.emit(&data_event, text);
                }
            };
            loop {
                let live = started.load(Ordering::Acquire);
                let wait = match (live, first) {
                    (true, Some(t)) => Duration::from_millis(4).saturating_sub(t.elapsed()),
                    (false, _) => Duration::from_millis(20),
                    _ => Duration::from_millis(250),
                };
                match rx.recv_timeout(wait) {
                    Ok(chunk) => {
                        pending.extend_from_slice(&chunk);
                        if first.is_none() {
                            first = Some(Instant::now());
                        }
                        if pending.len() < 256 * 1024 {
                            continue;
                        }
                    }
                    Err(RecvTimeoutError::Timeout) => {}
                    Err(RecvTimeoutError::Disconnected) => {
                        let until = Instant::now() + Duration::from_secs(3);
                        while !started.load(Ordering::Acquire) && Instant::now() < until {
                            thread::sleep(Duration::from_millis(20));
                        }
                        flush(&mut pending);
                        let code = exit_rx.recv_timeout(Duration::from_secs(3)).unwrap_or(0);
                        let _ = app.emit(&format!("pty:exit:{id}"), code);
                        break;
                    }
                }
                if started.load(Ordering::Acquire) && !pending.is_empty() {
                    flush(&mut pending);
                    first = if pending.is_empty() { None } else { Some(Instant::now()) };
                }
            }
        });
    }

    terms.sessions.lock().unwrap().insert(id.clone(), Session { master: pair.master, writer, killer, cwd, started });
    Ok(id)
}

#[tauri::command]
fn pty_start_read(terms: State<Terminals>, id: String) {
    if let Some(s) = terms.sessions.lock().unwrap().get(&id) {
        s.started.store(true, Ordering::Release);
    }
}

#[tauri::command]
fn pty_write(terms: State<Terminals>, id: String, data: String) -> Result<(), String> {
    if let Some(s) = terms.sessions.lock().unwrap().get_mut(&id) {
        s.writer.write_all(data.as_bytes()).map_err(|e| e.to_string())?;
        s.writer.flush().map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn pty_resize(terms: State<Terminals>, id: String, cols: u16, rows: u16) {
    if cols == 0 || rows == 0 {
        return;
    }
    if let Some(s) = terms.sessions.lock().unwrap().get(&id) {
        let _ = s.master.resize(PtySize { cols, rows, pixel_width: 0, pixel_height: 0 });
    }
}

#[tauri::command]
fn pty_destroy(terms: State<Terminals>, id: String) {
    if let Some(mut s) = terms.sessions.lock().unwrap().remove(&id) {
        let _ = s.killer.kill();
    }
}

#[tauri::command]
fn pty_exists(terms: State<Terminals>, id: String) -> bool {
    terms.sessions.lock().unwrap().contains_key(&id)
}

#[tauri::command]
fn pty_cwd(terms: State<Terminals>, id: String) -> String {
    terms.sessions.lock().unwrap().get(&id).map(|s| s.cwd.clone()).unwrap_or_else(home)
}

fn kill_all(app: &AppHandle) {
    let terms = app.state::<Terminals>();
    let mut sessions = terms.sessions.lock().unwrap();
    for (_, mut s) in sessions.drain() {
        let _ = s.killer.kill();
    }
}

/* ---------------------------- CLI detection -------------------------- */

#[derive(Default)]
struct DetectCache(Mutex<HashMap<String, (bool, Instant)>>);

fn command_exists(cmd: &str) -> bool {
    use std::os::windows::process::CommandExt;
    const CREATE_NO_WINDOW: u32 = 0x0800_0000;
    std::process::Command::new("where.exe")
        .arg(cmd)
        .creation_flags(CREATE_NO_WINDOW)
        .stdout(std::process::Stdio::null())
        .stderr(std::process::Stdio::null())
        .status()
        .map(|s| s.success())
        .unwrap_or(false)
}

#[tauri::command]
async fn cli_detect(app: AppHandle, commands: Vec<String>) -> HashMap<String, bool> {
    let list: Vec<String> = commands.into_iter().take(64).collect();
    let cache = app.state::<DetectCache>();
    let results: Vec<bool> = thread::scope(|scope| {
        let jobs: Vec<_> = list
            .iter()
            .map(|cmd| {
                let cache = &cache;
                scope.spawn(move || {
                    if cmd.is_empty() || !cmd.chars().all(|c| c.is_alphanumeric() || "_.@-".contains(c)) {
                        return false;
                    }
                    if let Some(&(ok, at)) = cache.0.lock().unwrap().get(cmd) {
                        if at.elapsed() < Duration::from_secs(30) {
                            return ok;
                        }
                    }
                    let ok = command_exists(cmd);
                    cache.0.lock().unwrap().insert(cmd.clone(), (ok, Instant::now()));
                    ok
                })
            })
            .collect();
        jobs.into_iter().map(|j| j.join().unwrap_or(false)).collect()
    });
    list.into_iter().zip(results).collect()
}

/* -------------------------------- window ----------------------------- */

#[tauri::command]
async fn select_directory(window: WebviewWindow) -> Option<String> {
    use tauri_plugin_dialog::DialogExt;
    window.dialog().file().set_parent(&window).blocking_pick_folder().map(|p| p.to_string())
}

#[tauri::command]
fn window_minimize(window: WebviewWindow) {
    let _ = window.minimize();
}

#[tauri::command]
fn window_maximize(window: WebviewWindow) {
    if window.is_maximized().unwrap_or(false) {
        let _ = window.unmaximize();
    } else {
        let _ = window.maximize();
    }
}

#[tauri::command]
fn window_close(window: WebviewWindow) {
    let _ = window.close();
}

#[tauri::command]
fn window_is_maximized(window: WebviewWindow) -> bool {
    window.is_maximized().unwrap_or(false)
}

#[tauri::command]
fn window_start_drag(window: WebviewWindow) {
    let _ = window.start_dragging();
}

/// What the Electron preload exposed synchronously: home folder, Windows
/// build (xterm needs it for ConPTY quirks) and the app version.
fn env_script(app: &AppHandle) -> String {
    let build = windows_build().unwrap_or(0);
    serde_json::json!({
        "homeDir": home(),
        "osBuild": build,
        "version": app.package_info().version.to_string(),
    })
    .to_string()
}

fn windows_build() -> Option<u32> {
    use std::os::windows::process::CommandExt;
    // "Microsoft Windows [Version 10.0.26200.1234]"
    let out = std::process::Command::new("cmd.exe").args(["/C", "ver"]).creation_flags(0x0800_0000).output().ok()?;
    let text = String::from_utf8_lossy(&out.stdout);
    let ver = text.split("Version ").nth(1)?;
    ver.split('.').nth(2)?.trim_end_matches(|c: char| !c.is_ascii_digit()).parse().ok()
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app = tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_clipboard_manager::init())
        .plugin(tauri_plugin_opener::init())
        .manage(Terminals::default())
        .manage(StoreLock(Mutex::new(())))
        .manage(DetectCache::default())
        .setup(|app| {
            let handle = app.handle().clone();
            let mut builder = WebviewWindowBuilder::new(app, "main", WebviewUrl::default())
                .title("dzzspace")
                .inner_size(1400.0, 900.0)
                .min_inner_size(900.0, 600.0)
                .decorations(false)
                .background_color(Color(8, 8, 11, 255))
                // a terminal app must not lose Ctrl+R / F5 / Ctrl+P / Ctrl+F to the browser
                .browser_accelerator_keys(false)
                .initialization_script(format!("window.__DZZ_ENV__ = {};", env_script(&handle)));
            if std::env::var("DZZ_USER_DATA").map(|v| !v.is_empty()).unwrap_or(false) {
                builder = builder.data_directory(user_data_dir().join("webview"));
            }
            let window = builder.build()?;

            // tell the title bar when the window maximizes or restores; Windows
            // reports the new state a moment after the resize, so look shortly after
            let w = window.clone();
            let last = Arc::new(Mutex::new(window.is_maximized().unwrap_or(false)));
            window.on_window_event(move |event| {
                if let WindowEvent::Resized(_) = event {
                    let w = w.clone();
                    let last = last.clone();
                    thread::spawn(move || {
                        thread::sleep(Duration::from_millis(60));
                        let now = w.is_maximized().unwrap_or(false);
                        let mut prev = last.lock().unwrap();
                        if *prev != now {
                            *prev = now;
                            let _ = w.emit("window:maximized", now);
                        }
                    });
                }
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            pty_create,
            pty_start_read,
            pty_write,
            pty_resize,
            pty_destroy,
            pty_exists,
            pty_cwd,
            store_get,
            store_set,
            cli_detect,
            select_directory,
            window_minimize,
            window_maximize,
            window_close,
            window_is_maximized,
            window_start_drag,
        ])
        .build(tauri::generate_context!())
        .expect("error while building dzzspace");

    app.run(|handle, event| {
        if let RunEvent::Exit = event {
            kill_all(handle);
        }
    });
}
