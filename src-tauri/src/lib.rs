pub mod analyzer;
pub mod arabic_patches;
pub mod dlss_swapper;
pub mod game_mods;
pub mod http;
pub mod ini;
pub mod installer;
pub mod logs;
pub mod mfg_unlocker;
pub mod mod_engines_db;
pub mod models;
pub mod nvapi_drs;
pub mod optiscaler;
pub mod packages;
pub mod save_files;
pub mod scanner;
pub mod state;
pub mod system;

use crate::analyzer::{analyze_game, PROXY_ORDER};
use crate::arabic_patches::{
    download_and_verify_catalog_arabic_patch, fetch_or_load_arabic_catalog,
    install_arabic_patch_from_file_with_prev, prevalidate_arabic_patch_file,
    run_arabic_installer_from_catalog_with_progress, uninstall_arabic_patch,
};
use crate::dlss_swapper::{
    ensure_cached_dll, fetch_or_load_manifest, has_any_swapped_dll_backup,
    resolve_authoritative_record, resolve_existing_backup_dll_path, restore_game_dll,
    scan_game_swappable_dlls, swap_game_dll_with_progress, validate_swappable_target_path,
};
use crate::game_mods::{
    build_game_mod_status_with_data_dir, build_mod_catalog_games_with_data_dir,
    inspect_local_mod_for_game, install_local_mod_for_game,
    install_prerequisite_for_game_with_progress, launch_mod_tool, uninstall_game_mod_entry,
};
use crate::ini::{preset_config, PresetKind};
use crate::installer::{
    apply_ini_only, dispatch_elevated_operation, install_mod, switch_proxy, uninstall_mod,
    upgrade_mod, ElevatedOperation, InstallRequest,
};
use crate::logs::inspect_game_log;
use crate::mfg_unlocker::{
    build_mfg_unlocker_status, download_mfg_unlocker_archive_with_progress,
    extract_mfg_unlocker_archive, fetch_latest_mfg_unlocker_release, fetch_sha256sums,
    install_mfg_unlocker, uninstall_mfg_unlocker,
};
use crate::models::{
    AppError, AppUpdateInfo, ArabicCatalog, ArabicInstallerLaunchResult, ArabicPatchEntry,
    ArabicPatchManifest, AutoUpdateResult, CommunityAnnouncement, DlssManifestSummary,
    DlssMfgDriverOverride, ModArchiveInspection,
    DlssMfgDriverStatus, DlssPresetOverride, DlssPresetStatus, DownloadProgressEvent, GameAnalysis,
    GameArtwork, GameEntry, GameModStatus, GameSwappableDll, IniConfig, LogDiagnostics,
    ManifestDllRecord, MfgUnlockerGameStatus, MfgUnlockerPackageInfo, ModCatalogGame,
    OptiScalerConfig, OptiScalerGameStatus, OptiScalerPackageInfo, PackageCapabilities,
    PackageInfo, ResolvedSavePath, RestoreAllSummary, SaveFileCatalog, SaveFileManifest,
    StorageInfo, SwappableDllKind, SystemReadiness,
};
use crate::save_files::{
    download_and_verify_catalog_save_with_progress, export_save_folder_to_zip,
    fetch_or_load_save_catalog, install_save_from_file, install_save_from_file_with_options,
    normalize_dir_key, resolve_save_target_dir, restore_save_backup, validate_save_target_dir,
    SaveInstallOptions,
};
use crate::nvapi_drs::{
    read_game_dlss_mfg_override, read_game_dlss_preset, set_game_dlss_mfg_override,
    set_game_dlss_preset,
};
use crate::optiscaler::{
    build_optiscaler_status, download_optiscaler_archive_with_progress,
    extract_optiscaler_archive, fetch_latest_optiscaler_release, install_optiscaler,
    uninstall_optiscaler,
};
use crate::packages::{
    check_app_update, detect_download_zips, download_release_zip_with_progress,
    fetch_community_announcement, fetch_latest_github_release, import_package_zip,
    should_update_engine, verify_app_installer_sha256,
};
use crate::scanner::{
    create_manual_game_entry, deduplicate_games, load_game_artwork, scan_all_games,
};
use crate::state::AppState;
use crate::system::probe_system_readiness;
use serde::Serialize;
use std::path::{Path, PathBuf};
use std::process::Command;
use std::sync::Mutex;
use tauri::async_runtime::Mutex as AsyncMutex;
use tauri::{Emitter, State};

#[derive(Default)]
pub struct SyncLocks {
    pub engine: AsyncMutex<()>,
    pub optiscaler: AsyncMutex<()>,
    pub mfg_unlocker: AsyncMutex<()>,
}

fn emit_download_stage(
    app: &tauri::AppHandle,
    task_id: &str,
    label: &str,
    stage: &str,
    detail: Option<String>,
) {
    let _ = app.emit(
        "download-progress",
        DownloadProgressEvent {
            task_id: task_id.to_string(),
            label: label.to_string(),
            stage: stage.to_string(),
            downloaded_bytes: 0,
            total_bytes: None,
            percent: if stage == "done" { Some(100.0) } else { None },
            speed_bps: 0,
            attempt: 1,
            max_attempts: 3,
            detail,
        },
    );
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct BootstrapState {
    pub system: SystemReadiness,
    pub language: String,
    pub app_version: String,
    pub last_seen_app_version: Option<String>,
    pub active_package_id: Option<String>,
    pub packages: Vec<PackageInfo>,
    pub detected_download_zips: Vec<String>,
    pub custom_scan_dirs: Vec<String>,
    pub games: Vec<GameEntry>,
}

pub struct ManagerContext {
    pub data_dir: PathBuf,
    pub state_path: PathBuf,
    pub state: AppState,
    pub games_cache: Vec<GameEntry>,
}

impl ManagerContext {
    pub fn new() -> Self {
        let data_dir = AppState::default_data_dir();
        let state_path = data_dir.join("state.json");
        let state = match AppState::load(&state_path) {
            Ok(s) => s,
            Err(_) => {
                if state_path.is_file() {
                    let backup = state_path.with_extension("json.corrupt");
                    let _ = std::fs::copy(&state_path, &backup);
                }
                AppState::default()
            }
        };
        let mut ctx = Self {
            data_dir,
            state_path,
            state,
            games_cache: Vec::new(),
        };
        ctx.refresh_games_cache();
        ctx
    }

    pub fn save(&self) -> Result<(), AppError> {
        self.state.save(&self.state_path)
    }

    pub fn active_package(&self) -> Option<PackageInfo> {
        if let Some(ref id) = self.state.active_package_id {
            if let Some(p) = self.state.packages.iter().find(|p| &p.id == id) {
                return Some(p.clone());
            }
        }
        self.state.packages.first().cloned()
    }

    pub fn refresh_games_cache(&mut self) {
        let custom_dirs: Vec<PathBuf> = self
            .state
            .custom_scan_dirs
            .iter()
            .map(PathBuf::from)
            .collect();
        let mut combined = scan_all_games(&custom_dirs);
        for mg in &self.state.manual_games {
            if Path::new(&mg.root_dir).exists() {
                combined.push(mg.clone());
            }
        }
        let mut scanned = deduplicate_games(combined);

        // Apply persisted EXE overrides and refresh anti-cheat tier metadata (so persisted manual games stay current)
        for g in &mut scanned {
            if let Some(override_exe) = self.state.exe_overrides.get(&g.id) {
                if Path::new(override_exe).is_file() {
                    g.exe_path = override_exe.clone();
                }
            }
            g.anticheat = crate::analyzer::detect_anticheat_for_game(
                &g.name,
                Path::new(&g.root_dir),
                Path::new(&g.exe_path),
            );
        }

        scanned.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
        self.games_cache = scanned;
    }

    pub fn find_game(&self, game_id: &str) -> Result<GameEntry, AppError> {
        self.games_cache
            .iter()
            .find(|g| g.id == game_id)
            .cloned()
            .ok_or_else(|| AppError::NotFound(format!("Game not found: {game_id}")))
    }

    pub fn active_frameshift_proxies_for(&self, game_id: &str) -> Vec<String> {
        let mut proxies = Vec::new();
        if let Some(m) = self.state.manifests.get(game_id) {
            if !m.proxy_name.is_empty() {
                proxies.push(m.proxy_name.clone());
            }
        }
        if let Some(m) = self.state.optiscaler_manifests.get(game_id) {
            if !m.proxy_name.is_empty() {
                proxies.push(m.proxy_name.clone());
            }
        }
        if let Some(m) = self.state.mfg_unlocker_manifests.get(game_id) {
            if !m.proxy_name.is_empty() {
                proxies.push(m.proxy_name.clone());
            }
        }
        proxies
    }

    pub fn analyze_by_id(&self, game_id: &str) -> Result<GameAnalysis, AppError> {
        let game = self.find_game(game_id)?;
        let active_pkg = self.active_package();
        let manifest_pkg_id = self
            .state
            .manifests
            .get(game_id)
            .map(|m| m.package_id.as_str());
        let backups_dir = self.data_dir.join("backups");
        Ok(analyze_game_snapshot(
            &game,
            active_pkg.as_ref(),
            &self.state.known_hashes,
            manifest_pkg_id,
            &backups_dir,
        ))
    }
}

fn analyze_game_snapshot(
    game: &GameEntry,
    active_pkg: Option<&PackageInfo>,
    known_hashes: &std::collections::HashMap<String, String>,
    manifest_pkg_id: Option<&str>,
    backups_dir: &Path,
) -> GameAnalysis {
    let mut analysis = analyze_game(
        Path::new(&game.root_dir),
        Path::new(&game.exe_path),
        active_pkg,
        known_hashes,
    );
    // Merge title-level anti-cheat detection (e.g. Steam name vs folder name)
    let title_ac = crate::analyzer::detect_anticheat_for_game(
        &game.name,
        Path::new(&game.root_dir),
        Path::new(&game.exe_path),
    );
    if title_ac.detected {
        analysis.anticheat.detected = true;
        for n in title_ac.names {
            if !analysis.anticheat.names.contains(&n) {
                analysis.anticheat.names.push(n);
            }
        }
        match (analysis.anticheat.tier, title_ac.tier) {
            (crate::models::AntiCheatTier::OnlineBlocked, _)
            | (_, crate::models::AntiCheatTier::OnlineBlocked) => {
                analysis.anticheat.tier = crate::models::AntiCheatTier::OnlineBlocked;
            }
            (crate::models::AntiCheatTier::HybridWarning, _)
            | (_, crate::models::AntiCheatTier::HybridWarning) => {
                analysis.anticheat.tier = crate::models::AntiCheatTier::HybridWarning;
            }
            _ => {}
        }
    }
    if let Some(pkg_id) = manifest_pkg_id {
        analysis.installed_package_id = Some(pkg_id.to_string());
        if let Some(active) = active_pkg {
            if analysis.installed && pkg_id != active.id {
                analysis.needs_upgrade = true;
            }
        }
    }
    analysis.has_swapped_dlls = has_any_swapped_dll_backup(backups_dir, &game.id);
    analysis
}

fn uninstall_mod_with_elevation(
    exe_dir: &Path,
    proxies: &[String],
    backups: &[crate::models::BackupRecord],
) -> Result<(), AppError> {
    match uninstall_mod(exe_dir, proxies, backups) {
        Ok(()) => Ok(()),
        Err(AppError::AccessDenied(_)) => dispatch_elevated_operation(ElevatedOperation::Uninstall {
            exe_dir: exe_dir.to_path_buf(),
            installed_proxies: proxies.to_vec(),
            backups: backups.to_vec(),
        })
        .map(|_| ()),
        Err(e) => Err(e),
    }
}

fn uninstall_optiscaler_with_elevation(
    manifest: &crate::models::OptiScalerManifest,
    exe_path: &Path,
) -> Result<(), AppError> {
    match uninstall_optiscaler(manifest, exe_path) {
        Ok(()) => Ok(()),
        Err(AppError::AccessDenied(_)) => {
            dispatch_elevated_operation(ElevatedOperation::UninstallOptiScaler {
                manifest: manifest.clone(),
                exe_path: exe_path.to_path_buf(),
            })
            .map(|_| ())
        }
        Err(e) => Err(e),
    }
}

fn uninstall_mfg_unlocker_with_elevation(
    manifest: &crate::models::MfgUnlockerManifest,
    exe_path: &Path,
) -> Result<(), AppError> {
    match uninstall_mfg_unlocker(manifest, exe_path) {
        Ok(()) => Ok(()),
        Err(AppError::AccessDenied(_)) => {
            dispatch_elevated_operation(ElevatedOperation::UninstallMfgUnlocker {
                manifest: manifest.clone(),
                exe_path: exe_path.to_path_buf(),
            })
            .map(|_| ())
        }
        Err(e) => Err(e),
    }
}

fn uninstall_arabic_patch_with_elevation(manifest: &ArabicPatchManifest) -> Result<(), AppError> {
    match uninstall_arabic_patch(manifest) {
        Ok(()) => Ok(()),
        Err(AppError::AccessDenied(_)) => {
            dispatch_elevated_operation(ElevatedOperation::UninstallArabicPatch {
                manifest: manifest.clone(),
            })
            .map(|_| ())
        }
        Err(e) => Err(e),
    }
}

fn default_download_search_dirs() -> Vec<PathBuf> {
    let mut dirs = Vec::new();
    if let Some(home) = std::env::var_os("USERPROFILE").map(PathBuf::from) {
        dirs.push(home.join("Downloads"));
        dirs.push(home.join("Desktop"));
    }
    dirs
}

#[tauri::command]
async fn get_bootstrap_state(
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<BootstrapState, AppError> {
    let (language, last_seen_app_version, active_package_id, packages, custom_scan_dirs, games) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        (
            guard.state.language.clone(),
            guard.state.last_seen_app_version.clone(),
            guard.state.active_package_id.clone(),
            guard.state.packages.clone(),
            guard.state.custom_scan_dirs.clone(),
            guard.games_cache.clone(),
        )
    };

    let (system, detected) = tauri::async_runtime::spawn_blocking(|| {
        let sys = probe_system_readiness();
        let det: Vec<String> = detect_download_zips(&default_download_search_dirs())
            .into_iter()
            .map(|p| p.to_string_lossy().to_string())
            .collect();
        (sys, det)
    })
    .await
    .map_err(|e| AppError::Validation(format!("Bootstrap task failed: {e}")))?;

    Ok(BootstrapState {
        system,
        language,
        app_version: env!("CARGO_PKG_VERSION").to_string(),
        last_seen_app_version,
        active_package_id,
        packages,
        detected_download_zips: detected,
        custom_scan_dirs,
        games,
    })
}

#[tauri::command]
fn mark_whats_new_seen(
    version: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<(), AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let trimmed = version.trim();
    guard.state.last_seen_app_version = if trimmed.is_empty() {
        Some(env!("CARGO_PKG_VERSION").to_string())
    } else {
        Some(trimmed.to_string())
    };
    guard.save()
}

#[tauri::command]
fn set_language(language: String, ctx: State<'_, Mutex<ManagerContext>>) -> Result<(), AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    guard.state.language = if language == "en" {
        "en".into()
    } else {
        "ar".into()
    };
    guard.save()
}

#[tauri::command]
fn import_package(
    zip_path: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<PackageInfo, AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let pkgs_dir = guard.data_dir.join("packages");
    let (info, hashes) = import_package_zip(Path::new(&zip_path), &pkgs_dir)?;
    for (h, label) in hashes {
        guard.state.known_hashes.insert(h, label);
    }
    guard.state.active_package_id = Some(info.id.clone());
    guard.state.packages.insert(0, info.clone());
    guard.save()?;
    Ok(info)
}

#[tauri::command]
fn set_active_package(
    package_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<(), AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    if !guard.state.packages.iter().any(|p| p.id == package_id) {
        return Err(AppError::NotFound(format!("Package not found: {package_id}")));
    }
    guard.state.active_package_id = Some(package_id);
    guard.save()
}

#[tauri::command]
fn delete_package(
    package_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<(), AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    if let Some(pos) = guard.state.packages.iter().position(|p| p.id == package_id) {
        let removed = guard.state.packages.remove(pos);
        let _ = std::fs::remove_dir_all(&removed.root_dir);
    }
    if guard.state.active_package_id.as_deref() == Some(package_id.as_str()) {
        guard.state.active_package_id = guard.state.packages.first().map(|p| p.id.clone());
    }
    guard.save()
}

#[tauri::command]
async fn scan_games(ctx: State<'_, Mutex<ManagerContext>>) -> Result<Vec<GameEntry>, AppError> {
    let (custom_dirs, manual_games, exe_overrides) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        (
            guard
                .state
                .custom_scan_dirs
                .iter()
                .map(PathBuf::from)
                .collect::<Vec<_>>(),
            guard.state.manual_games.clone(),
            guard.state.exe_overrides.clone(),
        )
    };

    let scanned = tauri::async_runtime::spawn_blocking(move || {
        let mut combined = scan_all_games(&custom_dirs);
        for mg in &manual_games {
            if Path::new(&mg.root_dir).exists() {
                combined.push(mg.clone());
            }
        }
        let mut deduped = deduplicate_games(combined);
        for g in &mut deduped {
            if let Some(override_exe) = exe_overrides.get(&g.id) {
                if Path::new(override_exe).is_file() {
                    g.exe_path = override_exe.clone();
                }
            }
            g.anticheat = crate::analyzer::detect_anticheat_for_game(
                &g.name,
                Path::new(&g.root_dir),
                Path::new(&g.exe_path),
            );
        }
        deduped.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
        deduped
    })
    .await
    .map_err(|e| AppError::Validation(format!("Game scan task failed: {e}")))?;

    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    guard.games_cache = scanned.clone();
    Ok(scanned)
}

#[tauri::command]
fn add_manual_game(
    input_path: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<GameEntry, AppError> {
    let entry = create_manual_game_entry(Path::new(&input_path))?;
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    if let Some(pos) = guard
        .state
        .manual_games
        .iter()
        .position(|g| g.id == entry.id)
    {
        guard.state.manual_games[pos] = entry.clone();
    } else {
        guard.state.manual_games.push(entry.clone());
    }
    guard.save()?;
    guard.refresh_games_cache();
    Ok(entry)
}

#[tauri::command]
fn remove_game(game_id: String, ctx: State<'_, Mutex<ManagerContext>>) -> Result<(), AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    guard.state.manual_games.retain(|g| g.id != game_id);
    guard.state.exe_overrides.remove(&game_id);
    guard.save()?;
    guard.refresh_games_cache();
    Ok(())
}

#[tauri::command]
fn set_custom_scan_dirs(
    dirs: Vec<String>,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<Vec<GameEntry>, AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    guard.state.custom_scan_dirs = dirs;
    guard.save()?;
    guard.refresh_games_cache();
    Ok(guard.games_cache.clone())
}

#[tauri::command]
fn set_game_exe(
    game_id: String,
    exe_path: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<GameEntry, AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let game = guard.find_game(&game_id)?;
    let canon_root = std::fs::canonicalize(Path::new(&game.root_dir))
        .map_err(|_| AppError::NotFound("Game folder no longer exists".into()))?;
    let canon_exe = std::fs::canonicalize(Path::new(&exe_path))
        .map_err(|_| AppError::NotFound("Selected executable does not exist".into()))?;
    let is_exe = canon_exe
        .extension()
        .and_then(|s| s.to_str())
        .map(|s| s.eq_ignore_ascii_case("exe"))
        .unwrap_or(false);
    if !canon_exe.is_file() || !is_exe || !canon_exe.starts_with(&canon_root) {
        return Err(AppError::Validation(
            "Selected executable must be a .exe inside the game folder".into(),
        ));
    }
    guard
        .state
        .exe_overrides
        .insert(game_id.clone(), exe_path);
    guard.save()?;
    guard.refresh_games_cache();
    guard.find_game(&game_id)
}

#[tauri::command]
async fn analyze_game_cmd(
    game_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<GameAnalysis, AppError> {
    let (game, active_pkg, known_hashes, manifest_pkg_id, backups_dir) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        (
            guard.find_game(&game_id)?,
            guard.active_package(),
            guard.state.known_hashes.clone(),
            guard
                .state
                .manifests
                .get(&game_id)
                .map(|m| m.package_id.clone()),
            guard.data_dir.join("backups"),
        )
    };

    tauri::async_runtime::spawn_blocking(move || {
        analyze_game_snapshot(
            &game,
            active_pkg.as_ref(),
            &known_hashes,
            manifest_pkg_id.as_deref(),
            &backups_dir,
        )
    })
    .await
    .map_err(|e| AppError::Validation(format!("Game analysis task failed: {e}")))
}

#[tauri::command]
fn get_preset_config(
    preset: PresetKind,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<IniConfig, AppError> {
    let guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let caps = guard
        .active_package()
        .map(|p| p.capabilities)
        .unwrap_or(PackageCapabilities {
            has_xefg: true,
            has_sr: false,
            has_rr: false,
        });
    Ok(preset_config(preset, &caps))
}

#[tauri::command]
fn install_game_mod(
    game_id: String,
    proxy_name: String,
    config: IniConfig,
    confirm_anticheat: bool,
    allow_backup_foreign: bool,
    upgrade_gen_a_runtime: Option<bool>,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<GameAnalysis, AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let game = guard.find_game(&game_id)?;
    let pkg = guard
        .active_package()
        .ok_or_else(|| AppError::Validation("No dlssg_for_sm86 package imported yet".into()))?;
    let backups_dir = guard.data_dir.join("backups");

    let upgrade_gen_a_dlssg_path = if upgrade_gen_a_runtime.unwrap_or(false) {
        let current = guard.analyze_by_id(&game_id)?;
        if current.dlssg_generation == crate::models::DlssgGeneration::GenA {
            current.dlssg_path.map(PathBuf::from)
        } else {
            None
        }
    } else {
        None
    };

    let ac = crate::analyzer::detect_anticheat_for_game(
        &game.name,
        Path::new(&game.root_dir),
        Path::new(&game.exe_path),
    );
    if ac.is_hard_blocked() || (ac.is_hybrid_warning() && !confirm_anticheat) {
        return Err(AppError::AntiCheatBlocked(ac.names.join(", ")));
    }
    if installer::is_game_exe_running(Path::new(&game.exe_path)) {
        return Err(AppError::GameRunning(game.exe_path.clone()));
    }

    // Prevent conflict: cleanly remove OptiScaler & MFG Unlocker first (propagate failures with UAC fallback!)
    if let Some(opti_manifest) = guard.state.optiscaler_manifests.get(&game_id).cloned() {
        uninstall_optiscaler_with_elevation(&opti_manifest, Path::new(&game.exe_path))?;
        guard.state.optiscaler_manifests.remove(&game_id);
        let _ = guard.save();
    }
    if let Some(mfg_manifest) = guard.state.mfg_unlocker_manifests.get(&game_id).cloned() {
        uninstall_mfg_unlocker_with_elevation(&mfg_manifest, Path::new(&game.exe_path))?;
        guard.state.mfg_unlocker_manifests.remove(&game_id);
        let _ = guard.save();
    }

    let req = InstallRequest {
        game_id: game.id.clone(),
        game_name: game.name.clone(),
        game_root: PathBuf::from(&game.root_dir),
        exe_path: PathBuf::from(&game.exe_path),
        proxy_name,
        config,
        confirm_anticheat,
        allow_backup_foreign,
        upgrade_gen_a_dlssg_path,
    };

    let mut manifest = match install_mod(&req, &pkg, &backups_dir, &guard.state.known_hashes) {
        Ok(m) => m,
        Err(AppError::AccessDenied(_)) => {
            let res = dispatch_elevated_operation(ElevatedOperation::Install {
                req,
                pkg: pkg.clone(),
                backups_dir,
                known_hashes: guard.state.known_hashes.clone(),
            })?;
            res.manifest
                .ok_or_else(|| AppError::Validation("Missing install manifest".into()))?
        }
        Err(e) => return Err(e),
    };

    // Preserve prior backup records on reinstall so original game files are never orphaned
    if let Some(prev) = guard.state.manifests.get(&game_id) {
        for old_bak in &prev.backups {
            if !manifest
                .backups
                .iter()
                .any(|b| b.backup_path == old_bak.backup_path)
            {
                manifest.backups.push(old_bak.clone());
            }
        }
    }

    guard.state.manifests.insert(game_id.clone(), manifest);
    guard.save()?;
    guard.analyze_by_id(&game_id)
}

#[tauri::command]
fn apply_game_ini(
    game_id: String,
    config: IniConfig,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<GameAnalysis, AppError> {
    let guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let game = guard.find_game(&game_id)?;
    let exe_dir = Path::new(&game.exe_path)
        .parent()
        .unwrap_or_else(|| Path::new(&game.root_dir))
        .to_path_buf();
    let caps = guard
        .active_package()
        .map(|p| p.capabilities)
        .unwrap_or(PackageCapabilities {
            has_xefg: true,
            has_sr: false,
            has_rr: false,
        });

    if let Err(AppError::AccessDenied(_)) = apply_ini_only(&exe_dir, &config, &caps) {
        dispatch_elevated_operation(ElevatedOperation::ApplyIni {
            exe_dir,
            cfg: config,
            caps,
        })?;
    }
    guard.analyze_by_id(&game_id)
}

#[tauri::command]
fn upgrade_game_mod(
    game_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<GameAnalysis, AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let game = guard.find_game(&game_id)?;
    if installer::is_game_exe_running(Path::new(&game.exe_path)) {
        return Err(AppError::GameRunning(game.exe_path));
    }
    let pkg = guard
        .active_package()
        .ok_or_else(|| AppError::Validation("No active package selected".into()))?;
    let analysis = guard.analyze_by_id(&game_id)?;
    let current_proxy = analysis
        .installed_proxy
        .unwrap_or_else(|| "version.dll".into());
    let exe_dir = PathBuf::from(&analysis.exe_dir);

    let mut manifest = match upgrade_mod(&exe_dir, &game.id, &current_proxy, &pkg) {
        Ok(m) => m,
        Err(AppError::AccessDenied(_)) => {
            let res = dispatch_elevated_operation(ElevatedOperation::Upgrade {
                exe_dir,
                game_id: game.id.clone(),
                current_proxy,
                pkg: pkg.clone(),
            })?;
            res.manifest
                .ok_or_else(|| AppError::Validation("Missing upgrade manifest".into()))?
        }
        Err(e) => return Err(e),
    };

    if let Some(prev) = guard.state.manifests.get(&game_id) {
        manifest.backups = prev.backups.clone();
    }
    guard.state.manifests.insert(game_id.clone(), manifest);
    guard.save()?;
    guard.analyze_by_id(&game_id)
}

#[tauri::command]
fn switch_game_proxy(
    game_id: String,
    new_proxy: String,
    allow_backup_foreign: bool,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<GameAnalysis, AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let game = guard.find_game(&game_id)?;
    if installer::is_game_exe_running(Path::new(&game.exe_path)) {
        return Err(AppError::GameRunning(game.exe_path));
    }
    let pkg = guard
        .active_package()
        .ok_or_else(|| AppError::Validation("No active package selected".into()))?;
    let analysis = guard.analyze_by_id(&game_id)?;
    let old_proxy = analysis
        .installed_proxy
        .unwrap_or_else(|| "version.dll".into());
    let exe_dir = PathBuf::from(&analysis.exe_dir);
    let backups_dir = guard.data_dir.join("backups").join(&game_id);

    let new_backups = match switch_proxy(
        &exe_dir,
        &old_proxy,
        &new_proxy,
        &pkg,
        &backups_dir,
        &guard.state.known_hashes,
        allow_backup_foreign,
    ) {
        Ok(b) => b,
        Err(AppError::AccessDenied(_)) => {
            let res = dispatch_elevated_operation(ElevatedOperation::SwitchProxy {
                exe_dir,
                old_proxy,
                new_proxy: new_proxy.clone(),
                pkg: pkg.clone(),
                backups_dir,
                known_hashes: guard.state.known_hashes.clone(),
                allow_backup_foreign,
            })?;
            res.backups.unwrap_or_default()
        }
        Err(e) => return Err(e),
    };

    if let Some(manifest) = guard.state.manifests.get_mut(&game_id) {
        manifest.proxy_name = new_proxy;
        manifest.backups.extend(new_backups);
    }
    guard.save()?;
    guard.analyze_by_id(&game_id)
}

#[tauri::command]
fn uninstall_game_mod(
    game_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<GameAnalysis, AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let game = guard.find_game(&game_id)?;
    if installer::is_game_exe_running(Path::new(&game.exe_path)) {
        return Err(AppError::GameRunning(game.exe_path));
    }

    let analysis = guard.analyze_by_id(&game_id)?;
    let exe_dir = PathBuf::from(&analysis.exe_dir);

    let mut proxies_to_remove: Vec<String> = Vec::new();
    if let Some(p) = analysis.installed_proxy {
        proxies_to_remove.push(p);
    }
    for lp in analysis.legacy_proxies {
        if !proxies_to_remove.contains(&lp) {
            proxies_to_remove.push(lp);
        }
    }
    // Safety filter: only remove known proxy filenames
    proxies_to_remove.retain(|p| PROXY_ORDER.iter().any(|k| k.eq_ignore_ascii_case(p)));

    let backups = guard
        .state
        .manifests
        .get(&game_id)
        .map(|m| m.backups.clone())
        .unwrap_or_default();

    if let Err(AppError::AccessDenied(_)) = uninstall_mod(&exe_dir, &proxies_to_remove, &backups) {
        dispatch_elevated_operation(ElevatedOperation::Uninstall {
            exe_dir,
            installed_proxies: proxies_to_remove,
            backups,
        })?;
    }

    guard.state.manifests.remove(&game_id);
    guard.save()?;
    guard.analyze_by_id(&game_id)
}

#[tauri::command]
async fn inspect_game_log_cmd(
    game_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<LogDiagnostics, AppError> {
    let exe_path = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        guard.find_game(&game_id)?.exe_path
    };
    tauri::async_runtime::spawn_blocking(move || inspect_game_log(Path::new(&exe_path)))
        .await
        .map_err(|e| AppError::Validation(format!("Log inspection task failed: {e}")))
}

#[tauri::command]
fn open_folder(path: String) -> Result<(), AppError> {
    let trimmed = path.trim();
    if trimmed.is_empty()
        || trimmed.starts_with('/')
        || trimmed.starts_with('-')
        || trimmed.starts_with(r"\\")
    {
        return Err(AppError::Validation("Invalid folder path".into()));
    }
    let p = Path::new(trimmed);
    if !p.is_dir() {
        return Err(AppError::NotFound(format!(
            "Folder does not exist: {trimmed}"
        )));
    }
    Command::new("explorer.exe").arg(p).spawn()?;
    Ok(())
}

#[derive(Debug, PartialEq, Eq)]
enum LaunchTarget {
    SteamUri(String),
    Executable { exe: PathBuf, work_dir: PathBuf },
}

fn find_root_ue_bootstrapper(root_dir: &Path, exe_path: &Path) -> Option<PathBuf> {
    let exe_low = exe_path.to_string_lossy().to_ascii_lowercase();
    let is_deep_ue = exe_low.contains(r"\binaries\win64\")
        || exe_low.contains("/binaries/win64/")
        || exe_low.ends_with("-win64-shipping.exe");
    if !is_deep_ue {
        return None;
    }
    let blocked = [
        "unins",
        "uninstall",
        "crash",
        "redist",
        "prereq",
        "setup",
        "dxsetup",
        "vcredist",
        "easyanticheat",
        "battleye",
        "report",
    ];
    let mut candidates: Vec<PathBuf> = std::fs::read_dir(root_dir)
        .ok()?
        .flatten()
        .map(|e| e.path())
        .filter(|p| {
            if !p.is_file() {
                return false;
            }
            let name = p
                .file_name()
                .and_then(|s| s.to_str())
                .unwrap_or("")
                .to_ascii_lowercase();
            name.ends_with(".exe") && !blocked.iter().any(|b| name.contains(b))
        })
        .collect();
    candidates.sort();
    if candidates.len() == 1 {
        return candidates.into_iter().next();
    }
    None
}

fn resolve_launch_target(game: Option<&GameEntry>, exe_path: &Path) -> LaunchTarget {
    if let Some(g) = game {
        if let Some(ref app_id) = g.steam_app_id {
            let trimmed = app_id.trim();
            if !trimmed.is_empty() && trimmed.chars().all(|c| c.is_ascii_digit()) {
                return LaunchTarget::SteamUri(format!("steam://rungameid/{trimmed}"));
            }
        }
        let root = Path::new(&g.root_dir);
        if let Some(boot) = find_root_ue_bootstrapper(root, exe_path) {
            return LaunchTarget::Executable {
                exe: boot,
                work_dir: root.to_path_buf(),
            };
        }
    }
    let work_dir = exe_path
        .parent()
        .map(Path::to_path_buf)
        .unwrap_or_else(|| PathBuf::from("."));
    LaunchTarget::Executable {
        exe: exe_path.to_path_buf(),
        work_dir,
    }
}

#[tauri::command]
fn launch_game(
    exe_path: String,
    game_id: Option<String>,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<(), AppError> {
    let game = match game_id {
        Some(id) => {
            let guard = ctx
                .lock()
                .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
            Some(guard.find_game(&id)?)
        }
        None => {
            return Err(AppError::Validation(
                "Missing gameId for game launch".into(),
            ));
        }
    };
    let resolved_exe = game
        .as_ref()
        .map(|g| PathBuf::from(&g.exe_path))
        .unwrap_or_else(|| PathBuf::from(&exe_path));
    let target = resolve_launch_target(game.as_ref(), &resolved_exe);
    match target {
        LaunchTarget::SteamUri(uri) => shell_open_target(&uri),
        LaunchTarget::Executable { exe, work_dir } => {
            let is_exe = exe
                .extension()
                .and_then(|s| s.to_str())
                .map(|s| s.eq_ignore_ascii_case("exe"))
                .unwrap_or(false);
            if !exe.is_file() || !is_exe {
                return Err(AppError::NotFound(format!(
                    "Game executable not found: {}",
                    exe.display()
                )));
            }
            shell_open_with_dir(&exe.to_string_lossy(), Some(&work_dir)).or_else(|_| {
                let mut cmd = Command::new(&exe);
                cmd.current_dir(&work_dir);
                cmd.spawn()?;
                Ok(())
            })
        }
    }
}

pub(crate) fn shell_open_target(target_str: &str) -> Result<(), AppError> {
    shell_open_with_dir(target_str, None)
}

fn shell_open_with_dir(target_str: &str, work_dir: Option<&Path>) -> Result<(), AppError> {
    use std::os::windows::ffi::OsStrExt;
    use windows_sys::Win32::UI::Shell::ShellExecuteW;
    use windows_sys::Win32::UI::WindowsAndMessaging::SW_SHOWNORMAL;

    let verb: Vec<u16> = std::ffi::OsStr::new("open")
        .encode_wide()
        .chain(std::iter::once(0))
        .collect();
    let target: Vec<u16> = std::ffi::OsStr::new(target_str)
        .encode_wide()
        .chain(std::iter::once(0))
        .collect();
    let dir_wide: Option<Vec<u16>> = work_dir.map(|d| {
        d.as_os_str()
            .encode_wide()
            .chain(std::iter::once(0))
            .collect()
    });
    let dir_ptr = dir_wide
        .as_ref()
        .map(|v| v.as_ptr())
        .unwrap_or(std::ptr::null());

    let res = unsafe {
        ShellExecuteW(
            std::ptr::null_mut(),
            verb.as_ptr(),
            target.as_ptr(),
            std::ptr::null(),
            dir_ptr,
            SW_SHOWNORMAL,
        )
    };
    if (res as isize) <= 32 {
        return Err(AppError::Validation(format!(
            "Failed to launch target in Windows (code {})",
            res as isize
        )));
    }
    Ok(())
}

#[tauri::command]
fn open_external_url(url: String) -> Result<(), AppError> {
    let trimmed = url.trim();
    if !trimmed.starts_with("https://")
        || trimmed.chars().any(|c| c.is_control() || c == '"' || c == '\'')
    {
        return Err(AppError::Validation(
            "Only valid https:// URLs are allowed".into(),
        ));
    }
    shell_open_target(trimmed)
}

#[tauri::command]
fn open_hags_settings() -> Result<(), AppError> {
    shell_open_target("ms-settings:display-advancedgraphics")
}

#[tauri::command]
async fn get_game_artwork(
    game_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<GameArtwork, AppError> {
    let (game, cache_dir) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        (
            guard.find_game(&game_id)?,
            guard.data_dir.join("cache").join("artwork"),
        )
    };
    tauri::async_runtime::spawn_blocking(move || load_game_artwork(&game, &cache_dir))
        .await
        .map_err(|e| AppError::Validation(format!("Artwork task failed: {e}")))
}

#[tauri::command]
async fn check_app_update_cmd() -> Result<AppUpdateInfo, AppError> {
    let current = env!("CARGO_PKG_VERSION").to_string();
    tauri::async_runtime::spawn_blocking(move || check_app_update(&current))
        .await
        .map_err(|e| AppError::Validation(format!("Update check task failed: {e}")))
}

#[tauri::command]
async fn install_app_update_cmd(
    app: tauri::AppHandle,
    _download_url: Option<String>,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<(), AppError> {
    let updates_dir = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        guard.data_dir.join("cache").join("updates")
    };

    // Always resolve authoritative update asset URL from official GitHub release API
    let current = env!("CARGO_PKG_VERSION").to_string();
    let app_bg = app.clone();
    let dest = tauri::async_runtime::spawn_blocking(move || -> Result<PathBuf, AppError> {
        let info = check_app_update(&current);
        let url = info.download_url.ok_or_else(|| {
            AppError::Validation("No verified EzzFrame update installer available".into())
        })?;
        if !url.starts_with("https://github.com/berylm7/EzzFrame/releases/") {
            return Err(AppError::Validation("Unexpected update URL host".into()));
        }
        let sums_url = info.sha256sums_url.ok_or_else(|| {
            AppError::Validation(
                "Official SHA256SUMS.txt asset missing from release — update blocked for your safety."
                    .into(),
            )
        })?;
        if !sums_url.starts_with("https://github.com/berylm7/EzzFrame/releases/") {
            return Err(AppError::Validation("Unexpected SHA256SUMS.txt URL host".into()));
        }
        let sums_map = fetch_sha256sums(&sums_url)?;

        let raw_leaf = url
            .split('?')
            .next()
            .unwrap_or("")
            .rsplit('/')
            .next()
            .unwrap_or("EzzFrame-setup.exe")
            .to_string();
        let clean_name: String = raw_leaf
            .chars()
            .filter(|c| c.is_ascii_alphanumeric() || *c == '.' || *c == '-' || *c == '_')
            .collect();
        let filename = if clean_name.to_ascii_lowercase().ends_with(".exe")
            && !clean_name.contains("..")
        {
            clean_name
        } else {
            "EzzFrame-setup.exe".into()
        };
        let dest = updates_dir.join(&filename);
        let app_for_progress = app_bg.clone();
        let mut emit_cb = move |ev: DownloadProgressEvent| {
            let _ = app_for_progress.emit("download-progress", ev);
        };
        let dl_res = download_release_zip_with_progress(
            &url,
            &dest,
            "appUpdate",
            &format!("EzzFrame v{}", info.latest_version.as_deref().unwrap_or("update")),
            Some(&mut emit_cb),
        );
        match dl_res {
            Ok(()) => {
                emit_download_stage(&app_bg, "appUpdate", &filename, "verifying", None);
                if let Err(e) =
                    verify_app_installer_sha256(&dest, &[&raw_leaf, &filename], &sums_map)
                {
                    emit_download_stage(
                        &app_bg,
                        "appUpdate",
                        &filename,
                        "error",
                        Some(e.to_string()),
                    );
                    return Err(e);
                }
                emit_download_stage(&app_bg, "appUpdate", &filename, "done", None);
                Ok(dest)
            }
            Err(e) => {
                emit_download_stage(&app_bg, "appUpdate", &filename, "error", Some(e.to_string()));
                Err(e)
            }
        }
    })
    .await
    .map_err(|e| AppError::Validation(format!("Update download task failed: {e}")))??;

    // Launch NSIS installer in passive update mode with auto-relaunch:
    //   /P      = passive progress UI only (no wizard clicks or reinstall prompts)
    //   /UPDATE = clean in-place upgrade preserving settings & shortcuts
    //   /R      = automatically relaunch the updated EzzFrame when finished
    Command::new(&dest)
        .args(["/P", "/UPDATE", "/R"])
        .spawn()?;

    // Exit the current running instance right away so the installer replaces ezzframe.exe cleanly
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_millis(200));
        app.exit(0);
    });

    Ok(())
}

#[tauri::command]
fn get_game_dlss_preset_cmd(
    game_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<DlssPresetStatus, AppError> {
    let game = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        guard.find_game(&game_id)?
    };
    let exe_name = Path::new(&game.exe_path)
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("");
    if exe_name.is_empty() {
        return Ok(DlssPresetStatus {
            supported: false,
            preset: DlssPresetOverride::Default,
            has_driver_profile: false,
        });
    }
    Ok(read_game_dlss_preset(exe_name))
}

#[tauri::command]
fn set_game_dlss_preset_cmd(
    game_id: String,
    preset: DlssPresetOverride,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<DlssPresetStatus, AppError> {
    let game = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        guard.find_game(&game_id)?
    };
    let ac = crate::analyzer::detect_anticheat_for_game(
        &game.name,
        Path::new(&game.root_dir),
        Path::new(&game.exe_path),
    );
    if ac.is_hard_blocked() {
        return Err(AppError::AntiCheatBlocked(ac.names.join(", ")));
    }
    let exe_name = Path::new(&game.exe_path)
        .file_name()
        .and_then(|s| s.to_str())
        .ok_or_else(|| AppError::Validation("Invalid game executable name".into()))?;
    set_game_dlss_preset(&game.name, exe_name, preset)
}

#[tauri::command]
fn get_game_dlss_mfg_override_cmd(
    game_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<DlssMfgDriverStatus, AppError> {
    let game = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        guard.find_game(&game_id)?
    };
    let exe_name = Path::new(&game.exe_path)
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("");
    if exe_name.is_empty() {
        return Ok(DlssMfgDriverStatus {
            supported: false,
            mode: DlssMfgDriverOverride::Default,
            has_driver_profile: false,
        });
    }
    Ok(read_game_dlss_mfg_override(exe_name))
}

#[tauri::command]
fn set_game_dlss_mfg_override_cmd(
    game_id: String,
    mode: DlssMfgDriverOverride,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<DlssMfgDriverStatus, AppError> {
    let game = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        guard.find_game(&game_id)?
    };
    let ac = crate::analyzer::detect_anticheat_for_game(
        &game.name,
        Path::new(&game.root_dir),
        Path::new(&game.exe_path),
    );
    if ac.is_hard_blocked() {
        return Err(AppError::AntiCheatBlocked(ac.names.join(", ")));
    }
    let exe_name = Path::new(&game.exe_path)
        .file_name()
        .and_then(|s| s.to_str())
        .ok_or_else(|| AppError::Validation("Invalid game executable name".into()))?;
    set_game_dlss_mfg_override(&game.name, exe_name, mode)
}

#[tauri::command]
fn restore_all_games_cmd(
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<RestoreAllSummary, AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let games = guard.games_cache.clone();
    let backups_dir = guard.data_dir.join("backups");

    let mut restored_frame_gen = 0usize;
    let mut restored_dlls = 0usize;
    let mut skipped = 0usize;
    let mut cleared_manifests = Vec::new();

    for game in &games {
        // 1. Restore Frame Gen install if present
        if let Ok(analysis) = guard.analyze_by_id(&game.id) {
            if analysis.installed {
                let exe_dir = PathBuf::from(&analysis.exe_dir);
                let mut proxies: Vec<String> = Vec::new();
                if let Some(ref p) = analysis.installed_proxy {
                    proxies.push(p.clone());
                }
                for lp in &analysis.legacy_proxies {
                    if !proxies.contains(lp) {
                        proxies.push(lp.clone());
                    }
                }
                proxies.retain(|p| PROXY_ORDER.iter().any(|k| k.eq_ignore_ascii_case(p)));
                let backups = guard
                    .state
                    .manifests
                    .get(&game.id)
                    .map(|m| m.backups.clone())
                    .unwrap_or_default();

                match uninstall_mod(&exe_dir, &proxies, &backups) {
                    Ok(()) => {
                        restored_frame_gen += 1;
                        cleared_manifests.push(game.id.clone());
                    }
                    Err(AppError::AccessDenied(_)) => {
                        if dispatch_elevated_operation(ElevatedOperation::Uninstall {
                            exe_dir,
                            installed_proxies: proxies,
                            backups,
                        })
                        .is_ok()
                        {
                            restored_frame_gen += 1;
                            cleared_manifests.push(game.id.clone());
                        } else {
                            skipped += 1;
                        }
                    }
                    Err(_) => {
                        skipped += 1;
                    }
                }
            }
        }

        // 2. Restore any OptiScaler install for this game
        if let Some(opti_manifest) = guard.state.optiscaler_manifests.get(&game.id).cloned() {
            match uninstall_optiscaler_with_elevation(&opti_manifest, Path::new(&game.exe_path)) {
                Ok(()) => {
                    restored_frame_gen += 1;
                    guard.state.optiscaler_manifests.remove(&game.id);
                }
                Err(_) => {
                    skipped += 1;
                }
            }
        }

        // 2b. Restore any MFG Unlocker install for this game
        if let Some(mfg_manifest) = guard.state.mfg_unlocker_manifests.get(&game.id).cloned() {
            match uninstall_mfg_unlocker_with_elevation(&mfg_manifest, Path::new(&game.exe_path)) {
                Ok(()) => {
                    restored_frame_gen += 1;
                    guard.state.mfg_unlocker_manifests.remove(&game.id);
                }
                Err(_) => {
                    skipped += 1;
                }
            }
        }

        // 3. Restore any DLSS Swapper backups for this game
        let game_root_path = Path::new(&game.root_dir);
        let dlls = scan_game_swappable_dlls(game_root_path, &backups_dir, &game.id);
        for dll in dlls {
            if !dll.has_backup {
                continue;
            }
            let dst = PathBuf::from(&dll.path);
            match restore_game_dll(
                game_root_path,
                Path::new(&game.exe_path),
                &game.id,
                dll.kind,
                &dst,
                &backups_dir,
            ) {
                Ok(()) => restored_dlls += 1,
                Err(AppError::AccessDenied(_)) => {
                    if let Some(bak) = resolve_existing_backup_dll_path(
                        &backups_dir,
                        &game.id,
                        game_root_path,
                        &dst,
                        dll.kind,
                        true,
                    ) {
                        if dispatch_elevated_operation(ElevatedOperation::SwapDll {
                            src_path: bak.clone(),
                            dst_path: dst,
                        })
                        .is_ok()
                        {
                            let _ = std::fs::remove_file(&bak);
                            restored_dlls += 1;
                        } else {
                            skipped += 1;
                        }
                    } else {
                        skipped += 1;
                    }
                }
                Err(_) => skipped += 1,
            }
        }
    }

    for id in cleared_manifests {
        guard.state.manifests.remove(&id);
    }
    let _ = guard.save();

    Ok(RestoreAllSummary {
        restored_frame_gen,
        restored_dlls,
        skipped,
    })
}

fn dir_size_bytes(path: &Path) -> u64 {
    if !path.exists() {
        return 0;
    }
    walkdir::WalkDir::new(path)
        .into_iter()
        .flatten()
        .filter(|e| e.file_type().is_file())
        .filter_map(|e| e.metadata().ok())
        .map(|m| m.len())
        .sum()
}

fn compute_storage_info(data_dir: &Path) -> StorageInfo {
    let backups_bytes = dir_size_bytes(&data_dir.join("backups"));
    let cache_bytes = dir_size_bytes(&data_dir.join("cache"))
        + dir_size_bytes(&data_dir.join("dlss_cache"));
    StorageInfo {
        data_dir: data_dir.to_string_lossy().to_string(),
        backups_bytes,
        cache_bytes,
        defender_available: arabic_patches::is_defender_cli_available(),
    }
}

fn clear_transient_cache(data_dir: &Path) {
    let cache_root = data_dir.join("cache");
    for sub in [
        "ai",
        "arabic_installers",
        "arabic_dl",
        "save_dl",
        "mod_dl",
        "app_update",
        "artwork",
    ] {
        let p = cache_root.join(sub);
        if p.exists() {
            let _ = std::fs::remove_dir_all(&p);
        }
    }
    let dlss_cache = data_dir.join("dlss_cache");
    if dlss_cache.exists() {
        let _ = std::fs::remove_dir_all(&dlss_cache);
    }
}

#[tauri::command]
async fn get_storage_info_cmd(
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<StorageInfo, AppError> {
    let data_dir = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        guard.data_dir.clone()
    };
    tauri::async_runtime::spawn_blocking(move || compute_storage_info(&data_dir))
        .await
        .map_err(|e| AppError::Validation(format!("Storage info task failed: {e}")))
}

#[tauri::command]
async fn clear_app_cache_cmd(
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<StorageInfo, AppError> {
    let data_dir = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        guard.data_dir.clone()
    };
    tauri::async_runtime::spawn_blocking(move || {
        clear_transient_cache(&data_dir);
        compute_storage_info(&data_dir)
    })
    .await
    .map_err(|e| AppError::Validation(format!("Clear cache task failed: {e}")))
}

#[tauri::command]
async fn get_dlss_manifest(
    force_refresh: bool,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<DlssManifestSummary, AppError> {
    let data_dir = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        guard.data_dir.clone()
    };
    tauri::async_runtime::spawn_blocking(move || fetch_or_load_manifest(&data_dir, force_refresh))
        .await
        .map_err(|e| AppError::Validation(format!("DLSS manifest task failed: {e}")))?
}

#[tauri::command]
async fn scan_game_dlss_dlls(
    game_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<Vec<GameSwappableDll>, AppError> {
    let (game, backups_dir) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        (guard.find_game(&game_id)?, guard.data_dir.join("backups"))
    };
    tauri::async_runtime::spawn_blocking(move || {
        scan_game_swappable_dlls(Path::new(&game.root_dir), &backups_dir, &game.id)
    })
    .await
    .map_err(|e| AppError::Validation(format!("DLSS scan task failed: {e}")))
}

#[tauri::command]
async fn swap_game_dlss_cmd(
    app: tauri::AppHandle,
    game_id: String,
    target_path: String,
    record: ManifestDllRecord,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<Vec<GameSwappableDll>, AppError> {
    let (game, data_dir) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        (guard.find_game(&game_id)?, guard.data_dir.clone())
    };
    tauri::async_runtime::spawn_blocking(move || -> Result<Vec<GameSwappableDll>, AppError> {
        let cache_dir = data_dir.join("dlss_cache");
        let backups_dir = data_dir.join("backups");
        let verified_record = resolve_authoritative_record(&data_dir, &record)?;
        let dst = validate_swappable_target_path(
            Path::new(&game.root_dir),
            Path::new(&target_path),
            verified_record.kind,
        )?;

        let kind_key = match verified_record.kind {
            SwappableDllKind::Dlss => "dlss",
            SwappableDllKind::DlssG => "dlssG",
            SwappableDllKind::DlssD => "dlssD",
            SwappableDllKind::Xess => "xess",
            SwappableDllKind::Fsr31Dx12 => "fsr31Dx12",
        };
        let task_id = format!("dlssSwap:{kind_key}");
        let label = format!("{} v{}", verified_record.kind.filename(), verified_record.version);
        let app_for_cb = app.clone();
        let mut emit_cb = move |ev: DownloadProgressEvent| {
            let _ = app_for_cb.emit("download-progress", ev);
        };

        let swap_res = match swap_game_dll_with_progress(
            &game.name,
            Path::new(&game.root_dir),
            Path::new(&game.exe_path),
            &game.id,
            &dst,
            &verified_record,
            &cache_dir,
            &backups_dir,
            Some(&mut emit_cb),
        ) {
            Ok(()) => Ok(()),
            Err(AppError::AccessDenied(_)) => {
                let src = ensure_cached_dll(&verified_record, &cache_dir)?;
                dispatch_elevated_operation(ElevatedOperation::SwapDll {
                    src_path: src,
                    dst_path: dst,
                })
                .map(|_| ())
            }
            Err(e) => Err(e),
        };

        match swap_res {
            Ok(()) => {
                emit_download_stage(&app, &task_id, &label, "done", None);
            }
            Err(e) => {
                emit_download_stage(&app, &task_id, &label, "error", Some(e.to_string()));
                return Err(e);
            }
        }

        Ok(scan_game_swappable_dlls(
            Path::new(&game.root_dir),
            &backups_dir,
            &game.id,
        ))
    })
    .await
    .map_err(|e| AppError::Validation(format!("DLSS swap task failed: {e}")))?
}

#[tauri::command]
async fn restore_game_dlss_cmd(
    game_id: String,
    kind: SwappableDllKind,
    target_path: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<Vec<GameSwappableDll>, AppError> {
    let (game, data_dir) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        (guard.find_game(&game_id)?, guard.data_dir.clone())
    };
    tauri::async_runtime::spawn_blocking(move || -> Result<Vec<GameSwappableDll>, AppError> {
        let backups_dir = data_dir.join("backups");
        let game_root_path = Path::new(&game.root_dir);
        let dst =
            validate_swappable_target_path(game_root_path, Path::new(&target_path), kind)?;

        match restore_game_dll(
            game_root_path,
            Path::new(&game.exe_path),
            &game.id,
            kind,
            &dst,
            &backups_dir,
        ) {
            Ok(()) => {}
            Err(AppError::AccessDenied(_)) => {
                let bak = resolve_existing_backup_dll_path(
                    &backups_dir,
                    &game.id,
                    game_root_path,
                    &dst,
                    kind,
                    true,
                )
                .ok_or_else(|| AppError::NotFound("No original backup found".into()))?;
                dispatch_elevated_operation(ElevatedOperation::SwapDll {
                    src_path: bak.clone(),
                    dst_path: dst,
                })?;
                let _ = std::fs::remove_file(&bak);
            }
            Err(e) => return Err(e),
        }

        Ok(scan_game_swappable_dlls(
            Path::new(&game.root_dir),
            &backups_dir,
            &game.id,
        ))
    })
    .await
    .map_err(|e| AppError::Validation(format!("DLSS restore task failed: {e}")))?
}

#[tauri::command]
async fn auto_sync_engine_package(
    app: tauri::AppHandle,
    force: bool,
    ctx: State<'_, Mutex<ManagerContext>>,
    locks: State<'_, SyncLocks>,
) -> Result<AutoUpdateResult, AppError> {
    // Serialize concurrent engine sync calls (e.g. startup auto-sync + user clicking Activate)
    let _sync_guard = locks.engine.lock().await;

    const CHECK_COOLDOWN_SECS: u64 = 6 * 3600;
    let now_ts = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);

    let (data_dir, active_pkg, active_version, last_check_ts, has_any_package) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        let active = guard.active_package();
        let active_ver = active.as_ref().map(|p| p.version.clone());
        let has_pkg = !guard.state.packages.is_empty();
        (
            guard.data_dir.clone(),
            active,
            active_ver,
            guard.state.last_engine_check_ts,
            has_pkg,
        )
    };

    if !force && has_any_package && now_ts.saturating_sub(last_check_ts) < CHECK_COOLDOWN_SECS {
        return Ok(AutoUpdateResult {
            status: "up_to_date".into(),
            version: active_version,
            package: active_pkg,
            error: None,
        });
    }

    // If a previous serialized call just fetched the package seconds ago, reuse it immediately
    if force && has_any_package && now_ts.saturating_sub(last_check_ts) < 60 {
        return Ok(AutoUpdateResult {
            status: "up_to_date".into(),
            version: active_version,
            package: active_pkg,
            error: None,
        });
    }

    let pkgs_dir = data_dir.join("packages");
    let cache_dir = data_dir.join("cache").join("engine");
    let active_ver_bg = active_version.clone();
    let app_bg = app.clone();

    let bg_outcome = tauri::async_runtime::spawn_blocking(move || {
        emit_download_stage(&app_bg, "engine", "dlssg_for_sm86", "connecting", None);
        match fetch_latest_github_release() {
            Ok(release) => {
                if !should_update_engine(active_ver_bg.as_deref(), &release.tag) {
                    emit_download_stage(&app_bg, "engine", "dlssg_for_sm86", "done", None);
                    return Ok((false, Some(release.tag), None));
                }
                let label = format!("dlssg_for_sm86 v{}", release.tag);
                let tmp_zip = cache_dir.join(&release.asset_name);
                let app_for_cb = app_bg.clone();
                let mut emit_cb = move |ev: DownloadProgressEvent| {
                    let _ = app_for_cb.emit("download-progress", ev);
                };
                if let Err(e) = download_release_zip_with_progress(
                    &release.download_url,
                    &tmp_zip,
                    "engine",
                    &label,
                    Some(&mut emit_cb),
                ) {
                    emit_download_stage(&app_bg, "engine", &label, "error", Some(e.to_string()));
                    return Err(e);
                }
                emit_download_stage(&app_bg, "engine", &label, "extracting", None);
                let imported = import_package_zip(&tmp_zip, &pkgs_dir);
                let _ = std::fs::remove_file(&tmp_zip);
                match imported {
                    Ok((info, hashes)) => {
                        emit_download_stage(&app_bg, "engine", &label, "done", None);
                        Ok((true, Some(info.version.clone()), Some((info, hashes))))
                    }
                    Err(e) => {
                        emit_download_stage(&app_bg, "engine", &label, "error", Some(e.to_string()));
                        Err(e)
                    }
                }
            }
            Err(net_err) => {
                // Offline fallback on first run: silently import a local archive if present in Downloads
                if !has_any_package {
                    for local_zip in detect_download_zips(&default_download_search_dirs()) {
                        if let Ok((info, hashes)) = import_package_zip(&local_zip, &pkgs_dir) {
                            emit_download_stage(&app_bg, "engine", "dlssg_for_sm86", "done", None);
                            return Ok((true, Some(info.version.clone()), Some((info, hashes))));
                        }
                    }
                }
                emit_download_stage(
                    &app_bg,
                    "engine",
                    "dlssg_for_sm86",
                    "error",
                    Some(net_err.to_string()),
                );
                Err(net_err)
            }
        }
    })
    .await
    .map_err(|e| AppError::Validation(format!("Auto-update task panicked: {e}")))?;

    match bg_outcome {
        Ok((true, ver, Some((info, hashes)))) => {
            let mut guard = ctx
                .lock()
                .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
            for (h, label) in hashes {
                guard.state.known_hashes.insert(h, label);
            }
            guard.state.active_package_id = Some(info.id.clone());
            guard.state.packages.insert(0, info.clone());
            guard.state.last_engine_check_ts = now_ts;
            guard.save()?;
            Ok(AutoUpdateResult {
                status: "updated".into(),
                version: ver,
                package: Some(info),
                error: None,
            })
        }
        Ok((_, ver, _)) => {
            let mut guard = ctx
                .lock()
                .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
            guard.state.last_engine_check_ts = now_ts;
            let _ = guard.save();
            Ok(AutoUpdateResult {
                status: "up_to_date".into(),
                version: ver.or(active_version),
                package: active_pkg,
                error: None,
            })
        }
        Err(err) => Ok(AutoUpdateResult {
            status: "offline".into(),
            version: active_version,
            package: None,
            error: Some(err.to_string()),
        }),
    }
}

#[tauri::command]
async fn auto_sync_optiscaler_cmd(
    app: tauri::AppHandle,
    force: bool,
    ctx: State<'_, Mutex<ManagerContext>>,
    locks: State<'_, SyncLocks>,
) -> Result<Option<OptiScalerPackageInfo>, AppError> {
    let _sync_guard = locks.optiscaler.lock().await;

    const CHECK_COOLDOWN_SECS: u64 = 12 * 3600;
    let now_ts = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);

    let (data_dir, current_pkg, last_check) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        (
            guard.data_dir.clone(),
            guard.state.optiscaler_package.clone(),
            guard.state.last_optiscaler_check_ts,
        )
    };

    let has_valid = current_pkg
        .as_ref()
        .map(|p| Path::new(&p.root_dir).join("OptiScaler.dll").is_file())
        .unwrap_or(false);

    if !force && has_valid && now_ts.saturating_sub(last_check) < CHECK_COOLDOWN_SECS {
        return Ok(current_pkg);
    }

    let current_ver = current_pkg.as_ref().map(|p| p.version.clone());
    let opti_root = data_dir.join("optiscaler");
    let cache_dir = data_dir.join("cache").join("optiscaler");
    let app_bg = app.clone();

    let fetched = tauri::async_runtime::spawn_blocking(move || {
        emit_download_stage(&app_bg, "optiscaler", "OptiScaler", "connecting", None);
        let release = match fetch_latest_optiscaler_release() {
            Ok(r) => r,
            Err(e) => {
                emit_download_stage(&app_bg, "optiscaler", "OptiScaler", "error", Some(e.to_string()));
                return Err(e);
            }
        };
        if has_valid
            && current_ver
                .as_deref()
                .map(|v| v.eq_ignore_ascii_case(&release.tag))
                .unwrap_or(false)
        {
            emit_download_stage(&app_bg, "optiscaler", "OptiScaler", "done", None);
            return Ok(None);
        }
        let label = format!("OptiScaler v{}", release.tag);
        let archive_path = cache_dir.join(&release.asset_name);
        let app_for_cb = app_bg.clone();
        let mut emit_cb = move |ev: DownloadProgressEvent| {
            let _ = app_for_cb.emit("download-progress", ev);
        };
        if let Err(e) = download_optiscaler_archive_with_progress(
            &release.download_url,
            &archive_path,
            &label,
            Some(&mut emit_cb),
        ) {
            emit_download_stage(&app_bg, "optiscaler", &label, "error", Some(e.to_string()));
            return Err(e);
        }
        emit_download_stage(&app_bg, "optiscaler", &label, "extracting", None);
        let extracted = extract_optiscaler_archive(&archive_path, &opti_root, &release.tag);
        let _ = std::fs::remove_file(&archive_path);
        match extracted {
            Ok(info) => {
                emit_download_stage(&app_bg, "optiscaler", &label, "done", None);
                Ok(Some(info))
            }
            Err(e) => {
                emit_download_stage(&app_bg, "optiscaler", &label, "error", Some(e.to_string()));
                Err(e)
            }
        }
    })
    .await
    .map_err(|e| AppError::Validation(format!("OptiScaler sync task failed: {e}")))?;

    match fetched {
        Ok(Some(info)) => {
            let mut guard = ctx
                .lock()
                .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
            guard.state.optiscaler_package = Some(info.clone());
            guard.state.last_optiscaler_check_ts = now_ts;
            guard.save()?;
            Ok(Some(info))
        }
        Ok(None) => {
            let mut guard = ctx
                .lock()
                .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
            guard.state.last_optiscaler_check_ts = now_ts;
            let _ = guard.save();
            Ok(current_pkg)
        }
        Err(e) => {
            if has_valid {
                Ok(current_pkg)
            } else if force {
                Err(e)
            } else {
                Ok(None)
            }
        }
    }
}

#[tauri::command]
async fn get_optiscaler_status_cmd(
    game_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<OptiScalerGameStatus, AppError> {
    let (game, active_pkg, known_hashes, manifest_pkg_id, backups_dir, opti_pkg, opti_manifest) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        (
            guard.find_game(&game_id)?,
            guard.active_package(),
            guard.state.known_hashes.clone(),
            guard
                .state
                .manifests
                .get(&game_id)
                .map(|m| m.package_id.clone()),
            guard.data_dir.join("backups"),
            guard.state.optiscaler_package.clone(),
            guard.state.optiscaler_manifests.get(&game_id).cloned(),
        )
    };

    tauri::async_runtime::spawn_blocking(move || {
        let analysis = analyze_game_snapshot(
            &game,
            active_pkg.as_ref(),
            &known_hashes,
            manifest_pkg_id.as_deref(),
            &backups_dir,
        );
        let sys = probe_system_readiness();
        build_optiscaler_status(
            &game,
            analysis.graphics_api,
            sys.gpu_family,
            opti_pkg.as_ref(),
            opti_manifest.as_ref(),
        )
    })
    .await
    .map_err(|e| AppError::Validation(format!("OptiScaler status task failed: {e}")))
}

#[tauri::command]
async fn install_optiscaler_cmd(
    app: tauri::AppHandle,
    game_id: String,
    config: OptiScalerConfig,
    ctx: State<'_, Mutex<ManagerContext>>,
    locks: State<'_, SyncLocks>,
) -> Result<OptiScalerGameStatus, AppError> {
    // Ensure OptiScaler v0.9.5+ package is downloaded & cached first
    let pkg = match auto_sync_optiscaler_cmd(app.clone(), false, ctx.clone(), locks.clone()).await? {
        Some(p) if Path::new(&p.root_dir).join("OptiScaler.dll").is_file() => p,
        _ => auto_sync_optiscaler_cmd(app.clone(), true, ctx.clone(), locks.clone())
            .await?
            .ok_or_else(|| {
                AppError::Validation(
                    "Could not download OptiScaler — please check your internet connection.".into(),
                )
            })?,
    };

    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let game = guard.find_game(&game_id)?;
    let analysis = guard.analyze_by_id(&game_id)?;

    // Check anti-cheat & running game BEFORE removing any previous engine
    let ac = crate::analyzer::detect_anticheat_for_game(
        &game.name,
        Path::new(&game.root_dir),
        Path::new(&game.exe_path),
    );
    if ac.is_hard_blocked() {
        return Err(AppError::AntiCheatBlocked(ac.names.join(", ")));
    }
    if installer::is_game_exe_running(Path::new(&game.exe_path)) {
        return Err(AppError::GameRunning(game.exe_path.clone()));
    }

    // Prevent conflict: cleanly remove dlssg_for_sm86 and MFG Unlocker first (propagate failures with UAC fallback!)
    if analysis.installed {
        let exe_dir = PathBuf::from(&analysis.exe_dir);
        let mut proxies: Vec<String> = Vec::new();
        if let Some(ref p) = analysis.installed_proxy {
            proxies.push(p.clone());
        }
        for lp in &analysis.legacy_proxies {
            if !proxies.contains(lp) {
                proxies.push(lp.clone());
            }
        }
        proxies.retain(|p| PROXY_ORDER.iter().any(|k| k.eq_ignore_ascii_case(p)));
        let backups = guard
            .state
            .manifests
            .get(&game_id)
            .map(|m| m.backups.clone())
            .unwrap_or_default();
        uninstall_mod_with_elevation(&exe_dir, &proxies, &backups)?;
        guard.state.manifests.remove(&game_id);
        let _ = guard.save();
    }
    if let Some(mfg_manifest) = guard.state.mfg_unlocker_manifests.get(&game_id).cloned() {
        uninstall_mfg_unlocker_with_elevation(&mfg_manifest, Path::new(&game.exe_path))?;
        guard.state.mfg_unlocker_manifests.remove(&game_id);
        let _ = guard.save();
    }

    let backups_dir = guard.data_dir.join("backups");
    let prev = guard.state.optiscaler_manifests.get(&game_id).cloned();
    let manifest = match install_optiscaler(&game, &pkg, &config, &backups_dir, prev.as_ref()) {
        Ok(m) => m,
        Err(AppError::AccessDenied(_)) => {
            let res = dispatch_elevated_operation(ElevatedOperation::InstallOptiScaler {
                game: game.clone(),
                pkg: pkg.clone(),
                cfg: config.clone(),
                backups_dir,
                existing_manifest: prev,
            })?;
            res.optiscaler_manifest
                .ok_or_else(|| AppError::Validation("Missing OptiScaler manifest".into()))?
        }
        Err(e) => return Err(e),
    };
    guard
        .state
        .optiscaler_manifests
        .insert(game_id.clone(), manifest);
    guard.save()?;

    let sys = probe_system_readiness();
    Ok(build_optiscaler_status(
        &game,
        analysis.graphics_api,
        sys.gpu_family,
        guard.state.optiscaler_package.as_ref(),
        guard.state.optiscaler_manifests.get(&game_id),
    ))
}

#[tauri::command]
fn uninstall_optiscaler_cmd(
    game_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<OptiScalerGameStatus, AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let game = guard.find_game(&game_id)?;
    let analysis = guard.analyze_by_id(&game_id)?;
    if let Some(manifest) = guard.state.optiscaler_manifests.get(&game_id).cloned() {
        uninstall_optiscaler_with_elevation(&manifest, Path::new(&game.exe_path))?;
        guard.state.optiscaler_manifests.remove(&game_id);
        guard.save()?;
    }
    let sys = probe_system_readiness();
    Ok(build_optiscaler_status(
        &game,
        analysis.graphics_api,
        sys.gpu_family,
        guard.state.optiscaler_package.as_ref(),
        guard.state.optiscaler_manifests.get(&game_id),
    ))
}

#[tauri::command]
async fn auto_sync_mfg_unlocker_cmd(
    app: tauri::AppHandle,
    force: bool,
    ctx: State<'_, Mutex<ManagerContext>>,
    locks: State<'_, SyncLocks>,
) -> Result<Option<MfgUnlockerPackageInfo>, AppError> {
    let _sync_guard = locks.mfg_unlocker.lock().await;

    const CHECK_COOLDOWN_SECS: u64 = 12 * 3600;
    let now_ts = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .map(|d| d.as_secs())
        .unwrap_or(0);

    let (data_dir, current_pkg, last_check) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        (
            guard.data_dir.clone(),
            guard.state.mfg_unlocker_package.clone(),
            guard.state.last_mfg_unlocker_check_ts,
        )
    };

    let has_valid = current_pkg
        .as_ref()
        .map(|p| Path::new(&p.dll_path).is_file())
        .unwrap_or(false);

    if !force && has_valid && now_ts.saturating_sub(last_check) < CHECK_COOLDOWN_SECS {
        return Ok(current_pkg);
    }

    let current_ver = current_pkg.as_ref().map(|p| p.version.clone());
    let mfg_root = data_dir.join("mfg_unlocker");
    let cache_dir = data_dir.join("cache").join("mfg_unlocker");
    let app_bg = app.clone();

    let fetched = tauri::async_runtime::spawn_blocking(move || {
        emit_download_stage(&app_bg, "mfgUnlocker", "MFG Unlocker", "connecting", None);
        let release = match fetch_latest_mfg_unlocker_release() {
            Ok(r) => r,
            Err(e) => {
                emit_download_stage(
                    &app_bg,
                    "mfgUnlocker",
                    "MFG Unlocker",
                    "error",
                    Some(e.to_string()),
                );
                return Err(e);
            }
        };
        if has_valid
            && current_ver
                .as_deref()
                .map(|v| v.eq_ignore_ascii_case(&release.tag))
                .unwrap_or(false)
        {
            emit_download_stage(&app_bg, "mfgUnlocker", "MFG Unlocker", "done", None);
            return Ok(None);
        }
        let label = format!("MFG Unlocker v{}", release.tag);
        // Fail closed if SHA256SUMS.txt is published by the release but cannot be fetched
        let hashes = match release.sha256sums_url.as_deref() {
            Some(u) => match fetch_sha256sums(u) {
                Ok(h) => Some(h),
                Err(e) => {
                    emit_download_stage(&app_bg, "mfgUnlocker", &label, "error", Some(e.to_string()));
                    return Err(e);
                }
            },
            None => None,
        };
        let archive_path = cache_dir.join(&release.asset_name);
        let app_for_cb = app_bg.clone();
        let mut emit_cb = move |ev: DownloadProgressEvent| {
            let _ = app_for_cb.emit("download-progress", ev);
        };
        if let Err(e) = download_mfg_unlocker_archive_with_progress(
            &release.download_url,
            &archive_path,
            &label,
            Some(&mut emit_cb),
        ) {
            emit_download_stage(&app_bg, "mfgUnlocker", &label, "error", Some(e.to_string()));
            return Err(e);
        }
        emit_download_stage(&app_bg, "mfgUnlocker", &label, "extracting", None);
        let extracted = extract_mfg_unlocker_archive(
            &archive_path,
            &mfg_root,
            &release.tag,
            hashes.as_ref(),
        );
        let _ = std::fs::remove_file(&archive_path);
        match extracted {
            Ok(info) => {
                emit_download_stage(&app_bg, "mfgUnlocker", &label, "done", None);
                Ok(Some(info))
            }
            Err(e) => {
                emit_download_stage(&app_bg, "mfgUnlocker", &label, "error", Some(e.to_string()));
                Err(e)
            }
        }
    })
    .await
    .map_err(|e| AppError::Validation(format!("MFG Unlocker sync task failed: {e}")))?;

    match fetched {
        Ok(Some(info)) => {
            let mut guard = ctx
                .lock()
                .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
            guard.state.mfg_unlocker_package = Some(info.clone());
            guard.state.last_mfg_unlocker_check_ts = now_ts;
            guard.save()?;
            Ok(Some(info))
        }
        Ok(None) => {
            let mut guard = ctx
                .lock()
                .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
            guard.state.last_mfg_unlocker_check_ts = now_ts;
            let _ = guard.save();
            Ok(current_pkg)
        }
        Err(e) => {
            if has_valid {
                Ok(current_pkg)
            } else if force {
                Err(e)
            } else {
                Ok(None)
            }
        }
    }
}

#[tauri::command]
async fn get_mfg_unlocker_status_cmd(
    game_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<MfgUnlockerGameStatus, AppError> {
    let (game, active_pkg, known_hashes, manifest_pkg_id, backups_dir, mfg_pkg, mfg_manifest) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        (
            guard.find_game(&game_id)?,
            guard.active_package(),
            guard.state.known_hashes.clone(),
            guard
                .state
                .manifests
                .get(&game_id)
                .map(|m| m.package_id.clone()),
            guard.data_dir.join("backups"),
            guard.state.mfg_unlocker_package.clone(),
            guard.state.mfg_unlocker_manifests.get(&game_id).cloned(),
        )
    };

    tauri::async_runtime::spawn_blocking(move || {
        let analysis = analyze_game_snapshot(
            &game,
            active_pkg.as_ref(),
            &known_hashes,
            manifest_pkg_id.as_deref(),
            &backups_dir,
        );
        build_mfg_unlocker_status(
            &game,
            analysis.graphics_api,
            mfg_pkg.as_ref(),
            mfg_manifest.as_ref(),
        )
    })
    .await
    .map_err(|e| AppError::Validation(format!("MFG Unlocker status task failed: {e}")))
}

#[tauri::command]
async fn install_mfg_unlocker_cmd(
    app: tauri::AppHandle,
    game_id: String,
    proxy_name: String,
    ctx: State<'_, Mutex<ManagerContext>>,
    locks: State<'_, SyncLocks>,
) -> Result<MfgUnlockerGameStatus, AppError> {
    let pkg = match auto_sync_mfg_unlocker_cmd(app.clone(), false, ctx.clone(), locks.clone()).await? {
        Some(p) if Path::new(&p.dll_path).is_file() => p,
        _ => auto_sync_mfg_unlocker_cmd(app.clone(), true, ctx.clone(), locks.clone())
            .await?
            .ok_or_else(|| {
                AppError::Validation(
                    "Could not download MFG Unlocker — please check your internet connection."
                        .into(),
                )
            })?,
    };

    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let game = guard.find_game(&game_id)?;
    let analysis = guard.analyze_by_id(&game_id)?;

    // Check anti-cheat & running game BEFORE removing any previous engine
    let ac = crate::analyzer::detect_anticheat_for_game(
        &game.name,
        Path::new(&game.root_dir),
        Path::new(&game.exe_path),
    );
    if ac.is_hard_blocked() {
        return Err(AppError::AntiCheatBlocked(ac.names.join(", ")));
    }
    if installer::is_game_exe_running(Path::new(&game.exe_path)) {
        return Err(AppError::GameRunning(game.exe_path.clone()));
    }

    // Prevent conflict: cleanly remove dlssg_for_sm86 and OptiScaler first (propagate failures with UAC fallback!)
    if analysis.installed {
        let exe_dir = PathBuf::from(&analysis.exe_dir);
        let mut proxies: Vec<String> = Vec::new();
        if let Some(ref p) = analysis.installed_proxy {
            proxies.push(p.clone());
        }
        for lp in &analysis.legacy_proxies {
            if !proxies.contains(lp) {
                proxies.push(lp.clone());
            }
        }
        proxies.retain(|p| PROXY_ORDER.iter().any(|k| k.eq_ignore_ascii_case(p)));
        let backups = guard
            .state
            .manifests
            .get(&game_id)
            .map(|m| m.backups.clone())
            .unwrap_or_default();
        uninstall_mod_with_elevation(&exe_dir, &proxies, &backups)?;
        guard.state.manifests.remove(&game_id);
        let _ = guard.save();
    }
    if let Some(opti_manifest) = guard.state.optiscaler_manifests.get(&game_id).cloned() {
        uninstall_optiscaler_with_elevation(&opti_manifest, Path::new(&game.exe_path))?;
        guard.state.optiscaler_manifests.remove(&game_id);
        let _ = guard.save();
    }

    let backups_dir = guard.data_dir.join("backups");
    let prev = guard.state.mfg_unlocker_manifests.get(&game_id).cloned();
    let manifest = match install_mfg_unlocker(&game, &pkg, &proxy_name, &backups_dir, prev.as_ref())
    {
        Ok(m) => m,
        Err(AppError::AccessDenied(_)) => {
            let res = dispatch_elevated_operation(ElevatedOperation::InstallMfgUnlocker {
                game: game.clone(),
                pkg: pkg.clone(),
                proxy_name: proxy_name.clone(),
                backups_dir,
                existing_manifest: prev,
            })?;
            res.mfg_manifest
                .ok_or_else(|| AppError::Validation("Missing MFG Unlocker manifest".into()))?
        }
        Err(e) => return Err(e),
    };
    guard
        .state
        .mfg_unlocker_manifests
        .insert(game_id.clone(), manifest);
    guard.save()?;

    Ok(build_mfg_unlocker_status(
        &game,
        analysis.graphics_api,
        guard.state.mfg_unlocker_package.as_ref(),
        guard.state.mfg_unlocker_manifests.get(&game_id),
    ))
}

#[tauri::command]
fn uninstall_mfg_unlocker_cmd(
    game_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<MfgUnlockerGameStatus, AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let game = guard.find_game(&game_id)?;
    let analysis = guard.analyze_by_id(&game_id)?;
    if let Some(manifest) = guard.state.mfg_unlocker_manifests.get(&game_id).cloned() {
        uninstall_mfg_unlocker_with_elevation(&manifest, Path::new(&game.exe_path))?;
        guard.state.mfg_unlocker_manifests.remove(&game_id);
        guard.save()?;
    }

    Ok(build_mfg_unlocker_status(
        &game,
        analysis.graphics_api,
        guard.state.mfg_unlocker_package.as_ref(),
        guard.state.mfg_unlocker_manifests.get(&game_id),
    ))
}

#[tauri::command]
async fn get_arabic_catalog_cmd(
    force_refresh: bool,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<ArabicCatalog, AppError> {
    let data_dir = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        guard.data_dir.clone()
    };
    tauri::async_runtime::spawn_blocking(move || {
        fetch_or_load_arabic_catalog(&data_dir, force_refresh)
    })
    .await
    .map_err(|e| AppError::Validation(format!("Arabic catalog task failed: {e}")))?
}

#[tauri::command]
fn get_installed_arabic_patches_cmd(
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<Vec<ArabicPatchManifest>, AppError> {
    let guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    Ok(guard.state.arabic_manifests.values().cloned().collect())
}

#[tauri::command]
async fn install_arabic_patch_cmd(
    app: tauri::AppHandle,
    entry: ArabicPatchEntry,
    game_root: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<ArabicPatchManifest, AppError> {
    let root_bg = PathBuf::from(&game_root);
    if !root_bg.is_dir() {
        return Err(AppError::NotFound(format!(
            "Game folder does not exist: {game_root}"
        )));
    }
    let (data_dir, backups_dir, cache_dir, existing_manifest) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        (
            guard.data_dir.clone(),
            guard.data_dir.join("backups"),
            guard.data_dir.join("cache"),
            guard.state.arabic_manifests.get(&entry.id).cloned(),
        )
    };

    let entry_id = entry.id.clone();
    let entry_id_bg = entry_id.clone();
    let app_bg = app.clone();
    let (res, prev_uninstalled) = tauri::async_runtime::spawn_blocking(move || {
        let mut prev_uninstalled = false;
        let label_hint = entry.name.clone();
        let run = (|| -> Result<ArabicPatchManifest, AppError> {
            // Resolve authoritative entry from official Arabic catalog (never trust frontend URLs/hashes)
            let catalog = fetch_or_load_arabic_catalog(&data_dir, false)?;
            let verified_entry = catalog
                .games
                .into_iter()
                .find(|e| e.id == entry_id_bg)
                .ok_or_else(|| {
                    AppError::NotFound(format!(
                        "Arabic patch '{entry_id_bg}' not found in catalog"
                    ))
                })?;

            let app_for_cb = app_bg.clone();
            let mut emit_cb = move |ev: DownloadProgressEvent| {
                let _ = app_for_cb.emit("download-progress", ev);
            };
            let (tmp_file, ext) = download_and_verify_catalog_arabic_patch(
                &verified_entry,
                &cache_dir,
                Some(&mut emit_cb),
            )?;
            emit_download_stage(
                &app_bg,
                "arabicPatch",
                &verified_entry.name,
                "extracting",
                None,
            );

            // Cleanly uninstall previous patch (with UAC fallback if in Program Files) now that download & SHA-256 passed
            if let Some(ref prev) = existing_manifest {
                if let Err(e) = uninstall_arabic_patch_with_elevation(prev) {
                    let _ = std::fs::remove_file(&tmp_file);
                    return Err(e);
                }
                prev_uninstalled = true;
            }

            let mut dummy_prev = false;
            let install_res = match install_arabic_patch_from_file_with_prev(
                &verified_entry.id,
                &verified_entry.name,
                &root_bg,
                &tmp_file,
                &ext,
                &verified_entry.install_subdir,
                &verified_entry.version,
                &verified_entry.translator,
                &backups_dir,
                false,
                None,
                &mut dummy_prev,
            ) {
                Ok(m) => Ok(m),
                Err(AppError::AccessDenied(_)) => dispatch_elevated_operation(
                    ElevatedOperation::InstallArabicPatchFromFile {
                        patch_key: verified_entry.id.clone(),
                        game_name: verified_entry.name.clone(),
                        game_root: root_bg.clone(),
                        src_file: tmp_file.clone(),
                        archive_type: ext.clone(),
                        install_subdir: verified_entry.install_subdir.clone(),
                        version: verified_entry.version.clone(),
                        translator: verified_entry.translator.clone(),
                        backups_dir: backups_dir.clone(),
                        check_anticheat: false,
                        existing_manifest: None,
                    },
                )
                .and_then(|r| {
                    r.arabic_manifest.ok_or_else(|| {
                        AppError::Validation("Missing Arabic patch manifest".into())
                    })
                }),
                Err(e) => Err(e),
            };
            let _ = std::fs::remove_file(&tmp_file);
            install_res
        })();

        match &run {
            Ok(_) => emit_download_stage(&app_bg, "arabicPatch", &label_hint, "done", None),
            Err(e) => emit_download_stage(
                &app_bg,
                "arabicPatch",
                &label_hint,
                "error",
                Some(e.to_string()),
            ),
        }
        (run, prev_uninstalled)
    })
    .await
    .map_err(|e| AppError::Validation(format!("Arabic install task failed: {e}")))?;

    match res {
        Ok(manifest) => {
            let mut guard = ctx
                .lock()
                .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
            guard
                .state
                .arabic_manifests
                .insert(manifest.patch_key.clone(), manifest.clone());
            guard.save()?;
            Ok(manifest)
        }
        Err(err) => {
            if prev_uninstalled {
                if let Ok(mut guard) = ctx.lock() {
                    guard.state.arabic_manifests.remove(&entry_id);
                    let _ = guard.save();
                }
            }
            Err(err)
        }
    }
}

#[tauri::command]
async fn run_arabic_installer_cmd(
    app: tauri::AppHandle,
    entry: ArabicPatchEntry,
    game_root: Option<String>,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<ArabicInstallerLaunchResult, AppError> {
    let (data_dir, backups_dir, cache_dir, existing_manifest) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        (
            guard.data_dir.clone(),
            guard.data_dir.join("backups"),
            guard.data_dir.join("cache"),
            guard.state.arabic_manifests.get(&entry.id).cloned(),
        )
    };

    let entry_id = entry.id.clone();
    let entry_id_bg = entry_id.clone();
    let root_bg = game_root.map(PathBuf::from);
    let app_bg = app.clone();
    let (res, prev_uninstalled) = tauri::async_runtime::spawn_blocking(move || {
        let mut prev_uninstalled = false;
        let label_hint = entry.name.clone();
        let run = (|| -> Result<ArabicInstallerLaunchResult, AppError> {
            // Resolve authoritative entry from official Arabic catalog (never trust frontend URLs/hashes)
            let catalog = fetch_or_load_arabic_catalog(&data_dir, false)?;
            let verified_entry = catalog
                .games
                .into_iter()
                .find(|e| e.id == entry_id_bg)
                .ok_or_else(|| {
                    AppError::NotFound(format!(
                        "Arabic installer '{entry_id_bg}' not found in catalog"
                    ))
                })?;
            let app_for_cb = app_bg.clone();
            let mut emit_cb = move |ev: DownloadProgressEvent| {
                let _ = app_for_cb.emit("download-progress", ev);
            };
            run_arabic_installer_from_catalog_with_progress(
                &verified_entry,
                root_bg.as_deref(),
                &backups_dir,
                &cache_dir,
                existing_manifest.as_ref(),
                &mut prev_uninstalled,
                Some(&mut emit_cb),
            )
        })();
        match &run {
            Ok(_) => emit_download_stage(&app_bg, "arabicPatch", &label_hint, "done", None),
            Err(e) => emit_download_stage(
                &app_bg,
                "arabicPatch",
                &label_hint,
                "error",
                Some(e.to_string()),
            ),
        }
        (run, prev_uninstalled)
    })
    .await
    .map_err(|e| AppError::Validation(format!("Arabic installer task failed: {e}")))?;

    match res {
        Ok(result) => {
            if let Some(ref manifest) = result.manifest {
                let mut guard = ctx
                    .lock()
                    .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
                guard
                    .state
                    .arabic_manifests
                    .insert(manifest.patch_key.clone(), manifest.clone());
                guard.save()?;
            } else if prev_uninstalled {
                if let Ok(mut guard) = ctx.lock() {
                    guard.state.arabic_manifests.remove(&entry_id);
                    let _ = guard.save();
                }
            }
            Ok(result)
        }
        Err(err) => {
            if prev_uninstalled {
                if let Ok(mut guard) = ctx.lock() {
                    guard.state.arabic_manifests.remove(&entry_id);
                    let _ = guard.save();
                }
            }
            Err(err)
        }
    }
}

#[tauri::command]
fn install_local_arabic_patch_cmd(
    patch_path: String,
    game_root: String,
    game_name: String,
    game_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<ArabicPatchManifest, AppError> {
    let root_path = Path::new(&game_root);
    let src_path = Path::new(&patch_path);
    if !root_path.is_dir() {
        return Err(AppError::NotFound(format!(
            "Game folder not found: {game_root}"
        )));
    }
    let ac = crate::analyzer::detect_anticheat_for_game(&game_name, root_path, root_path);
    if ac.is_hard_blocked() {
        return Err(AppError::AntiCheatBlocked(ac.names.join(", ")));
    }
    // Pre-validate archive for Zip-Slip & hidden executables BEFORE uninstalling any previous local patch!
    prevalidate_arabic_patch_file(src_path, "")?;

    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let backups_dir = guard.data_dir.join("backups");
    let patch_key = format!("local-{game_id}");
    let root_norm = normalize_dir_key(root_path);

    // Uninstall any previous local patch for this same game_id or game_root first so no orphaned files remain
    let prev_local_keys: Vec<(String, ArabicPatchManifest)> = guard
        .state
        .arabic_manifests
        .iter()
        .filter(|(k, m)| {
            *k == &patch_key
                || (k.starts_with("local-")
                    && normalize_dir_key(Path::new(&m.game_root)) == root_norm)
        })
        .map(|(k, m)| (k.clone(), m.clone()))
        .collect();

    for (prev_key, prev_manifest) in prev_local_keys {
        uninstall_arabic_patch_with_elevation(&prev_manifest)?;
        guard.state.arabic_manifests.remove(&prev_key);
        let _ = guard.save();
    }

    let mut dummy_prev = false;
    let manifest = match install_arabic_patch_from_file_with_prev(
        &patch_key,
        &game_name,
        root_path,
        src_path,
        "",
        "auto_ue_mods",
        "Local",
        "Local file",
        &backups_dir,
        true,
        None,
        &mut dummy_prev,
    ) {
        Ok(m) => m,
        Err(AppError::AccessDenied(_)) => {
            let res = dispatch_elevated_operation(ElevatedOperation::InstallArabicPatchFromFile {
                patch_key: patch_key.clone(),
                game_name: game_name.clone(),
                game_root: root_path.to_path_buf(),
                src_file: src_path.to_path_buf(),
                archive_type: String::new(),
                install_subdir: "auto_ue_mods".into(),
                version: "Local".into(),
                translator: "Local file".into(),
                backups_dir,
                check_anticheat: true,
                existing_manifest: None,
            })?;
            res.arabic_manifest
                .ok_or_else(|| AppError::Validation("Missing Arabic patch manifest".into()))?
        }
        Err(e) => return Err(e),
    };
    guard
        .state
        .arabic_manifests
        .insert(manifest.patch_key.clone(), manifest.clone());
    guard.save()?;
    Ok(manifest)
}

#[tauri::command]
fn uninstall_arabic_patch_cmd(
    patch_key: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<(), AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    if let Some(manifest) = guard.state.arabic_manifests.get(&patch_key).cloned() {
        uninstall_arabic_patch_with_elevation(&manifest)?;
        guard.state.arabic_manifests.remove(&patch_key);
        guard.save()?;
    }
    Ok(())
}

#[tauri::command]
async fn get_community_announcement_cmd() -> Option<CommunityAnnouncement> {
    tauri::async_runtime::spawn_blocking(fetch_community_announcement)
        .await
        .ok()
        .flatten()
}

#[tauri::command]
async fn get_save_catalog_cmd(
    force_refresh: bool,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<SaveFileCatalog, AppError> {
    let data_dir = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        guard.data_dir.clone()
    };
    tauri::async_runtime::spawn_blocking(move || {
        fetch_or_load_save_catalog(&data_dir, force_refresh)
    })
    .await
    .map_err(|e| AppError::Validation(format!("Save catalog task failed: {e}")))?
}

#[tauri::command]
fn get_installed_saves_cmd(
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<Vec<SaveFileManifest>, AppError> {
    let guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    Ok(guard.state.save_manifests.values().cloned().collect())
}

#[tauri::command]
fn resolve_save_path_cmd(
    save_path: String,
    steam_app_id: Option<String>,
    game_root: Option<String>,
) -> Result<ResolvedSavePath, AppError> {
    let root_pb = game_root.map(PathBuf::from);
    resolve_save_target_dir(&save_path, steam_app_id.as_deref(), root_pb.as_deref())
}

#[tauri::command]
async fn install_save_file_cmd(
    app: tauri::AppHandle,
    entry_id: String,
    target_dir: String,
    game_id: Option<String>,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<SaveFileManifest, AppError> {
    let target_pb = PathBuf::from(&target_dir);
    validate_save_target_dir(&target_pb)?;

    let (data_dir, backups_dir, cache_dir, matched_game) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        let matched = game_id
            .as_deref()
            .and_then(|gid| guard.find_game(gid).ok());
        (
            guard.data_dir.clone(),
            guard.data_dir.join("backups"),
            guard.data_dir.join("cache"),
            matched,
        )
    };

    let matched_root = matched_game.as_ref().map(|g| PathBuf::from(&g.root_dir));
    let matched_exe = matched_game.as_ref().map(|g| PathBuf::from(&g.exe_path));

    if let Some(ref exe) = matched_exe {
        if installer::is_game_exe_running(exe) {
            return Err(AppError::GameRunning(exe.to_string_lossy().to_string()));
        }
    }

    // 1. Download & verify the new save archive BEFORE modifying or restoring any existing saves
    let app_bg = app.clone();
    let (verified_entry, tmp_file, ext) =
        tauri::async_runtime::spawn_blocking(move || {
            let catalog = fetch_or_load_save_catalog(&data_dir, false)?;
            let verified_entry = catalog
                .saves
                .into_iter()
                .find(|e| e.id == entry_id)
                .ok_or_else(|| {
                    AppError::NotFound(format!("Save file '{entry_id}' not found in catalog"))
                })?;
            let app_for_cb = app_bg.clone();
            let mut emit_cb = move |ev: DownloadProgressEvent| {
                let _ = app_for_cb.emit("download-progress", ev);
            };
            let dl_res = download_and_verify_catalog_save_with_progress(
                &verified_entry,
                &cache_dir,
                Some(&mut emit_cb),
            );
            match dl_res {
                Ok((tmp, ext)) => {
                    emit_download_stage(&app_bg, "saveFile", &verified_entry.name, "done", None);
                    Ok::<_, AppError>((verified_entry, tmp, ext))
                }
                Err(e) => {
                    emit_download_stage(
                        &app_bg,
                        "saveFile",
                        &verified_entry.name,
                        "error",
                        Some(e.to_string()),
                    );
                    Err(e)
                }
            }
        })
        .await
        .map_err(|e| AppError::Validation(format!("Save file download task failed: {e}")))??;

    // 2. Restore any previously installed save targeting this same folder so the player's
    //    true original save is always preserved as the backup (even when switching chapters).
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;

    let target_key = normalize_dir_key(&target_pb);
    let conflicting: Vec<(String, SaveFileManifest)> = guard
        .state
        .save_manifests
        .iter()
        .filter(|(k, m)| {
            *k == &verified_entry.id || normalize_dir_key(Path::new(&m.target_dir)) == target_key
        })
        .map(|(k, m)| (k.clone(), m.clone()))
        .collect();

    for (prev_key, prev_manifest) in conflicting {
        if let Err(e) = restore_save_backup(&prev_manifest, matched_exe.as_deref()) {
            let _ = std::fs::remove_file(&tmp_file);
            return Err(e);
        }
        guard.state.save_manifests.remove(&prev_key);
        let _ = guard.save();
    }

    let install_options = SaveInstallOptions {
        clean_before_extract: verified_entry.clean_before_extract,
        expected_files: verified_entry.expected_files.clone(),
        rebind_steam_id: verified_entry.rebind_steam_id.clone(),
    };

    let install_res = install_save_from_file_with_options(
        &verified_entry.id,
        &verified_entry.name,
        &verified_entry.title,
        &target_pb,
        &tmp_file,
        &ext,
        &verified_entry.version,
        &verified_entry.author,
        verified_entry.steam_app_id.clone(),
        matched_root.as_deref(),
        matched_exe.as_deref(),
        &backups_dir,
        &install_options,
    );
    let _ = std::fs::remove_file(&tmp_file);
    let manifest = install_res?;

    guard
        .state
        .save_manifests
        .insert(manifest.save_key.clone(), manifest.clone());
    guard.save()?;
    Ok(manifest)
}

#[tauri::command]
fn install_local_save_file_cmd(
    save_path: String,
    target_dir: String,
    game_name: String,
    save_title: String,
    save_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<SaveFileManifest, AppError> {
    let target_pb = PathBuf::from(&target_dir);
    validate_save_target_dir(&target_pb)?;

    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let backups_dir = guard.data_dir.join("backups");
    let save_key = format!("local-{save_id}");
    let target_key = normalize_dir_key(&target_pb);

    let conflicting: Vec<(String, SaveFileManifest)> = guard
        .state
        .save_manifests
        .iter()
        .filter(|(k, m)| {
            *k == &save_key || normalize_dir_key(Path::new(&m.target_dir)) == target_key
        })
        .map(|(k, m)| (k.clone(), m.clone()))
        .collect();

    for (prev_key, prev_manifest) in conflicting {
        restore_save_backup(&prev_manifest, None)?;
        guard.state.save_manifests.remove(&prev_key);
        let _ = guard.save();
    }

    let manifest = install_save_from_file(
        &save_key,
        &game_name,
        &save_title,
        &target_pb,
        Path::new(&save_path),
        "",
        "Local",
        "Local file",
        None,
        None,
        None,
        &backups_dir,
    )?;
    guard
        .state
        .save_manifests
        .insert(manifest.save_key.clone(), manifest.clone());
    guard.save()?;
    Ok(manifest)
}

#[tauri::command]
fn restore_save_file_cmd(
    save_key: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<(), AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    if let Some(manifest) = guard.state.save_manifests.get(&save_key).cloned() {
        let matched_exe = manifest
            .steam_app_id
            .as_deref()
            .and_then(|sid| {
                guard
                    .games_cache
                    .iter()
                    .find(|g| g.steam_app_id.as_deref() == Some(sid))
            })
            .map(|g| PathBuf::from(&g.exe_path));
        restore_save_backup(&manifest, matched_exe.as_deref())?;
        guard.state.save_manifests.remove(&save_key);
        guard.save()?;
    }
    Ok(())
}

#[tauri::command]
async fn export_save_folder_cmd(
    source_dir: String,
    dest_zip_path: String,
) -> Result<usize, AppError> {
    tauri::async_runtime::spawn_blocking(move || {
        export_save_folder_to_zip(Path::new(&source_dir), Path::new(&dest_zip_path))
    })
    .await
    .map_err(|e| AppError::Validation(format!("Save export task failed: {e}")))?
}

#[tauri::command]
fn get_mod_catalog_cmd(ctx: State<'_, Mutex<ManagerContext>>) -> Vec<ModCatalogGame> {
    let data_dir = ctx.lock().ok().map(|g| g.data_dir.clone());
    build_mod_catalog_games_with_data_dir(data_dir.as_deref())
}

#[tauri::command]
async fn sync_mod_engines_db_cmd(
    force_refresh: bool,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<usize, AppError> {
    let data_dir = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        guard.data_dir.clone()
    };
    let db = tauri::async_runtime::spawn_blocking(move || {
        crate::mod_engines_db::sync_remote_db(&data_dir, force_refresh)
    })
    .await
    .map_err(|e| AppError::Validation(format!("Mod engines DB sync failed: {e}")))??;
    Ok(db.engines.len())
}

#[tauri::command]
async fn get_game_mod_status_cmd(
    game_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<GameModStatus, AppError> {
    let (game, mods, data_dir) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        (
            guard.find_game(&game_id)?,
            guard
                .state
                .game_mods
                .get(&game_id)
                .cloned()
                .unwrap_or_default(),
            guard.data_dir.clone(),
        )
    };
    tauri::async_runtime::spawn_blocking(move || {
        build_game_mod_status_with_data_dir(&game, &mods, Some(&data_dir))
    })
    .await
    .map_err(|e| AppError::Validation(format!("Mod status task failed: {e}")))
}

#[tauri::command]
async fn inspect_game_mod_file_cmd(
    game_id: String,
    file_path: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<ModArchiveInspection, AppError> {
    let (game, data_dir, installed_mods) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        let game = guard.find_game(&game_id)?;
        let mods = guard
            .state
            .game_mods
            .get(&game_id)
            .cloned()
            .unwrap_or_default();
        (game, guard.data_dir.clone(), mods)
    };

    let src_pb = PathBuf::from(&file_path);
    tauri::async_runtime::spawn_blocking(move || {
        inspect_local_mod_for_game(&game, &src_pb, &data_dir, &installed_mods)
    })
    .await
    .map_err(|e| AppError::Validation(format!("Mod inspection task failed: {e}")))?
}

#[tauri::command]
fn launch_mod_tool_cmd(
    tool_path: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<(), AppError> {
    let guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let allowed_roots: Vec<PathBuf> = guard
        .games_cache
        .iter()
        .map(|g| PathBuf::from(&g.root_dir))
        .collect();
    launch_mod_tool(Path::new(&tool_path), &guard.data_dir, &allowed_roots)
}

#[tauri::command]
async fn install_game_mod_file_cmd(
    game_id: String,
    file_path: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<GameModStatus, AppError> {
    let (game, data_dir, active_proxies) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        let game = guard.find_game(&game_id)?;
        (
            game,
            guard.data_dir.clone(),
            guard.active_frameshift_proxies_for(&game_id),
        )
    };

    let game_clone = game.clone();
    let data_dir_clone = data_dir.clone();
    let src_pb = PathBuf::from(&file_path);
    let installed = tauri::async_runtime::spawn_blocking(move || -> Result<_, AppError> {
        match install_local_mod_for_game(&game_clone, &src_pb, &data_dir_clone, &active_proxies) {
            Ok(m) => Ok(m),
            Err(AppError::AccessDenied(_)) => dispatch_elevated_operation(
                ElevatedOperation::InstallLocalMod {
                    game: game_clone,
                    src_file: src_pb,
                    data_dir: data_dir_clone,
                    active_proxies,
                },
            )
            .and_then(|r| {
                r.installed_game_mod
                    .ok_or_else(|| AppError::Validation("Missing installed mod manifest".into()))
            }),
            Err(e) => Err(e),
        }
    })
    .await
    .map_err(|e| AppError::Validation(format!("Mod install task failed: {e}")))??;

    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let list = guard.state.game_mods.entry(game_id.clone()).or_default();
    if let Some(ref pid) = installed.prerequisite_id {
        list.retain(|m| m.prerequisite_id.as_deref() != Some(pid.as_str()));
    }
    list.insert(0, installed);
    let snapshot = list.clone();
    guard.save()?;
    Ok(build_game_mod_status_with_data_dir(
        &game,
        &snapshot,
        Some(&data_dir),
    ))
}

#[tauri::command]
async fn install_mod_prerequisite_cmd(
    app: tauri::AppHandle,
    game_id: String,
    prerequisite_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<GameModStatus, AppError> {
    let (game, data_dir, active_proxies) = {
        let guard = ctx
            .lock()
            .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
        let game = guard.find_game(&game_id)?;
        (
            game,
            guard.data_dir.clone(),
            guard.active_frameshift_proxies_for(&game_id),
        )
    };

    let game_clone = game.clone();
    let data_dir_clone = data_dir.clone();
    let pid_clone = prerequisite_id.clone();
    let app_bg = app.clone();
    let installed = tauri::async_runtime::spawn_blocking(move || -> Result<_, AppError> {
        let app_for_cb = app_bg.clone();
        let mut emit_cb = move |ev: DownloadProgressEvent| {
            let _ = app_for_cb.emit("download-progress", ev);
        };
        let res = match install_prerequisite_for_game_with_progress(
            &game_clone,
            &pid_clone,
            &data_dir_clone,
            &active_proxies,
            Some(&mut emit_cb),
        ) {
            Ok(m) => Ok(m),
            Err(AppError::AccessDenied(_)) => dispatch_elevated_operation(
                ElevatedOperation::InstallModPrerequisite {
                    game: game_clone,
                    prerequisite_id: pid_clone.clone(),
                    data_dir: data_dir_clone,
                    active_proxies,
                },
            )
            .and_then(|r| {
                r.installed_game_mod.ok_or_else(|| {
                    AppError::Validation("Missing installed prerequisite manifest".into())
                })
            }),
            Err(e) => Err(e),
        };
        match &res {
            Ok(_) => emit_download_stage(&app_bg, "gameMod", &pid_clone, "done", None),
            Err(e) => emit_download_stage(
                &app_bg,
                "gameMod",
                &pid_clone,
                "error",
                Some(e.to_string()),
            ),
        }
        res
    })
    .await
    .map_err(|e| AppError::Validation(format!("Prerequisite install task failed: {e}")))??;

    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let list = guard.state.game_mods.entry(game_id.clone()).or_default();
    list.retain(|m| m.prerequisite_id.as_deref() != Some(prerequisite_id.as_str()));
    list.push(installed);
    let snapshot = list.clone();
    guard.save()?;
    Ok(build_game_mod_status_with_data_dir(
        &game,
        &snapshot,
        Some(&data_dir),
    ))
}

#[tauri::command]
fn uninstall_game_mod_entry_cmd(
    game_id: String,
    mod_id: String,
    ctx: State<'_, Mutex<ManagerContext>>,
) -> Result<GameModStatus, AppError> {
    let mut guard = ctx
        .lock()
        .map_err(|_| AppError::Validation("State lock poisoned".into()))?;
    let game = guard.find_game(&game_id)?;
    let data_dir = guard.data_dir.clone();
    let existing = guard
        .state
        .game_mods
        .get(&game_id)
        .cloned()
        .unwrap_or_default();
    if let Some(target) = existing.iter().find(|m| m.mod_id == mod_id) {
        match uninstall_game_mod_entry(
            target,
            Path::new(&game.root_dir),
            Path::new(&game.exe_path),
            &existing,
        ) {
            Ok(()) => {}
            Err(AppError::AccessDenied(_)) => {
                dispatch_elevated_operation(ElevatedOperation::UninstallGameModEntry {
                    entry: target.clone(),
                    game_root: PathBuf::from(&game.root_dir),
                    exe_path: PathBuf::from(&game.exe_path),
                    other_mods: existing.clone(),
                })?;
            }
            Err(e) => return Err(e),
        }
        let list = guard.state.game_mods.entry(game_id.clone()).or_default();
        list.retain(|m| m.mod_id != mod_id);
        let snapshot = list.clone();
        guard.save()?;
        return Ok(build_game_mod_status_with_data_dir(
            &game,
            &snapshot,
            Some(&data_dir),
        ));
    }
    Ok(build_game_mod_status_with_data_dir(
        &game,
        &existing,
        Some(&data_dir),
    ))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .manage(Mutex::new(ManagerContext::new()))
        .manage(SyncLocks::default())
        .invoke_handler(tauri::generate_handler![
            get_bootstrap_state,
            mark_whats_new_seen,
            set_language,
            import_package,
            set_active_package,
            delete_package,
            auto_sync_engine_package,
            auto_sync_optiscaler_cmd,
            get_optiscaler_status_cmd,
            install_optiscaler_cmd,
            uninstall_optiscaler_cmd,
            auto_sync_mfg_unlocker_cmd,
            get_mfg_unlocker_status_cmd,
            install_mfg_unlocker_cmd,
            uninstall_mfg_unlocker_cmd,
            get_arabic_catalog_cmd,
            get_installed_arabic_patches_cmd,
            install_arabic_patch_cmd,
            run_arabic_installer_cmd,
            install_local_arabic_patch_cmd,
            uninstall_arabic_patch_cmd,
            get_save_catalog_cmd,
            get_community_announcement_cmd,
            get_installed_saves_cmd,
            resolve_save_path_cmd,
            install_save_file_cmd,
            install_local_save_file_cmd,
            restore_save_file_cmd,
            export_save_folder_cmd,
            get_mod_catalog_cmd,
            sync_mod_engines_db_cmd,
            get_game_mod_status_cmd,
            inspect_game_mod_file_cmd,
            launch_mod_tool_cmd,
            install_game_mod_file_cmd,
            install_mod_prerequisite_cmd,
            uninstall_game_mod_entry_cmd,
            scan_games,
            add_manual_game,
            remove_game,
            set_custom_scan_dirs,
            set_game_exe,
            analyze_game_cmd,
            get_preset_config,
            install_game_mod,
            apply_game_ini,
            upgrade_game_mod,
            switch_game_proxy,
            uninstall_game_mod,
            inspect_game_log_cmd,
            open_folder,
            launch_game,
            open_external_url,
            open_hags_settings,
            get_game_artwork,
            check_app_update_cmd,
            install_app_update_cmd,
            get_game_dlss_preset_cmd,
            set_game_dlss_preset_cmd,
            get_game_dlss_mfg_override_cmd,
            set_game_dlss_mfg_override_cmd,
            restore_all_games_cmd,
            get_storage_info_cmd,
            clear_app_cache_cmd,
            get_dlss_manifest,
            scan_game_dlss_dlls,
            swap_game_dlss_cmd,
            restore_game_dlss_cmd,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}

#[cfg(test)]
mod launch_tests {
    use super::*;
    use crate::models::{AntiCheatStatus, GameSource};
    use tempfile::tempdir;

    #[test]
    fn resolves_steam_uri_and_ue_root_bootstrapper_and_direct_exe() {
        let tmp = tempdir().unwrap();
        let root = tmp.path().join("PBZero");
        let bin = root.join("PBZero").join("Binaries").join("Win64");
        std::fs::create_dir_all(&bin).unwrap();
        let shipping = bin.join("PBZero-Win64-Shipping.exe");
        let bootstrapper = root.join("PBZero.exe");
        let uninst = root.join("unins000.exe");
        std::fs::write(&shipping, b"MZ").unwrap();
        std::fs::write(&bootstrapper, b"MZ").unwrap();
        std::fs::write(&uninst, b"MZ").unwrap();

        let steam_game = GameEntry {
            id: "steam-1".into(),
            name: "Phantom Blade Zero".into(),
            source: GameSource::Steam,
            root_dir: root.to_string_lossy().to_string(),
            exe_path: shipping.to_string_lossy().to_string(),
            candidate_exes: vec![shipping.to_string_lossy().to_string()],
            steam_app_id: Some("2456780".into()),
            anticheat: AntiCheatStatus::default(),
        };
        assert_eq!(
            resolve_launch_target(Some(&steam_game), &shipping),
            LaunchTarget::SteamUri("steam://rungameid/2456780".into())
        );

        let manual_ue = GameEntry {
            steam_app_id: None,
            source: GameSource::Manual,
            ..steam_game
        };
        assert_eq!(
            resolve_launch_target(Some(&manual_ue), &shipping),
            LaunchTarget::Executable {
                exe: bootstrapper.clone(),
                work_dir: root.clone(),
            }
        );

        let direct = tmp.path().join("IndieGame").join("game.exe");
        assert_eq!(
            resolve_launch_target(None, &direct),
            LaunchTarget::Executable {
                exe: direct.clone(),
                work_dir: tmp.path().join("IndieGame"),
            }
        );
    }

    #[test]
    fn clear_transient_cache_preserves_backups_and_state() {
        let tmp = tempdir().unwrap();
        let backups = tmp.path().join("backups").join("game-1");
        let ai_cache = tmp.path().join("cache").join("ai").join("abcd1234");
        let dlss_cache = tmp.path().join("dlss_cache");
        std::fs::create_dir_all(&backups).unwrap();
        std::fs::create_dir_all(&ai_cache).unwrap();
        std::fs::create_dir_all(&dlss_cache).unwrap();
        std::fs::write(backups.join("orig.dll"), vec![1u8; 1024]).unwrap();
        std::fs::write(tmp.path().join("state.json"), b"{}").unwrap();
        std::fs::write(ai_cache.join("pkg.zip"), vec![2u8; 2048]).unwrap();
        std::fs::write(dlss_cache.join("dlss.zip"), vec![3u8; 512]).unwrap();

        let before = compute_storage_info(tmp.path());
        assert_eq!(before.backups_bytes, 1024);
        assert_eq!(before.cache_bytes, 2560);

        clear_transient_cache(tmp.path());
        let after = compute_storage_info(tmp.path());
        assert_eq!(after.backups_bytes, 1024);
        assert_eq!(after.cache_bytes, 0);
        assert!(backups.join("orig.dll").is_file());
        assert!(tmp.path().join("state.json").is_file());
    }
}
