use crate::analyzer::detect_anticheat_for_game;
use crate::models::{
    AppError, ArabicCatalog, ArabicInstallerLaunchResult, ArabicPatchEntry, ArabicPatchManifest,
    BackupRecord, DownloadProgressEvent,
};
use crate::packages::sha256_file;
use sha2::{Digest, Sha256};
use std::collections::HashMap;
use std::fs::File;
use std::io::{Read, Seek, SeekFrom};
#[cfg(windows)]
use std::os::windows::process::CommandExt;
use std::path::{Component, Path, PathBuf};
use std::process::Command;
use std::time::SystemTime;
use sysinfo::{ProcessesToUpdate, System};
use walkdir::WalkDir;

#[cfg(windows)]
const CREATE_NO_WINDOW: u32 = 0x0800_0000;

pub const ARABIC_CATALOG_URL: &str =
    "https://raw.githubusercontent.com/berylm7/FrameShift-Arabic/main/manifest.json";

fn safe_rel_path(raw: &str) -> Result<PathBuf, AppError> {
    let norm = raw.replace('\\', "/");
    if norm.starts_with('/') || norm.contains(':') {
        return Err(AppError::Validation(format!(
            "Unsafe path in Arabic patch archive: {raw}"
        )));
    }
    let mut out = PathBuf::new();
    for comp in Path::new(&norm).components() {
        match comp {
            Component::Normal(p) => out.push(p),
            Component::CurDir => {}
            Component::ParentDir | Component::RootDir | Component::Prefix(_) => {
                return Err(AppError::Validation(format!(
                    "Path traversal detected in Arabic patch archive: {raw}"
                )));
            }
        }
    }
    Ok(out)
}

pub fn parse_arabic_catalog_json(raw: &str) -> Result<ArabicCatalog, AppError> {
    let clean = raw.trim_start_matches('\u{FEFF}');
    let catalog: ArabicCatalog = serde_json::from_str(clean)?;
    Ok(catalog)
}

pub fn fetch_or_load_arabic_catalog(
    data_dir: &Path,
    force_refresh: bool,
) -> Result<ArabicCatalog, AppError> {
    let cache_file = data_dir.join("cache").join("arabic_catalog.json");

    let fetch_live = || -> Result<ArabicCatalog, AppError> {
        let (body, _) = crate::http::get_text_with_retry(ARABIC_CATALOG_URL, &[], 2)
            .map_err(|e| AppError::Validation(format!("Failed fetching Arabic catalog: {e}")))?;
        let parsed = parse_arabic_catalog_json(&body)?;
        if let Some(p) = cache_file.parent() {
            let _ = std::fs::create_dir_all(p);
        }
        let _ = std::fs::write(&cache_file, body.trim_start_matches('\u{FEFF}'));
        Ok(parsed)
    };

    if force_refresh {
        return fetch_live().or_else(|e| {
            if let Ok(cached) = std::fs::read_to_string(&cache_file) {
                parse_arabic_catalog_json(&cached)
            } else {
                Err(e)
            }
        });
    }

    // Try live first with short timeout; fall back gracefully to local cache or empty catalog offline
    if let Ok(live) = fetch_live() {
        return Ok(live);
    }
    if let Ok(cached) = std::fs::read_to_string(&cache_file) {
        if let Ok(parsed) = parse_arabic_catalog_json(&cached) {
            return Ok(parsed);
        }
    }
    Ok(ArabicCatalog::default())
}

pub fn detect_ue_paks_mods_dir(game_root: &Path) -> Option<PathBuf> {
    for entry in WalkDir::new(game_root)
        .max_depth(4)
        .into_iter()
        .flatten()
    {
        if !entry.file_type().is_dir() {
            continue;
        }
        let name = entry.file_name().to_string_lossy();
        if name.eq_ignore_ascii_case("Paks") {
            if let Some(parent) = entry.path().parent() {
                if parent
                    .file_name()
                    .and_then(|s| s.to_str())
                    .map(|s| s.eq_ignore_ascii_case("Content"))
                    .unwrap_or(false)
                {
                    let parent_grand = parent
                        .parent()
                        .and_then(|p| p.file_name())
                        .and_then(|s| s.to_str())
                        .unwrap_or("");
                    if !parent_grand.eq_ignore_ascii_case("Engine") {
                        return Some(entry.path().join("~mods"));
                    }
                }
            }
        }
    }
    None
}

pub fn resolve_arabic_install_dir(
    game_root: &Path,
    install_subdir: &str,
    is_single_pak: bool,
) -> Result<PathBuf, AppError> {
    let trimmed = install_subdir.trim();
    if trimmed.eq_ignore_ascii_case("auto_ue_mods") || (trimmed.is_empty() && is_single_pak) {
        if let Some(mods_dir) = detect_ue_paks_mods_dir(game_root) {
            return Ok(mods_dir);
        }
        return Ok(game_root.to_path_buf());
    }
    if trimmed.is_empty() {
        return Ok(game_root.to_path_buf());
    }
    let rel = safe_rel_path(trimmed)?;
    Ok(game_root.join(rel))
}

/// Executable / script extensions rejected inside direct-extracted Arabic patch archives.
const FORBIDDEN_ARABIC_ARCHIVE_EXTENSIONS: &[&str] = &[
    "exe", "msi", "bat", "cmd", "ps1", "vbs", "vbe", "js", "jse", "wsf", "scr", "com", "pif",
    "hta",
];

fn check_forbidden_arabic_extension(path: &Path) -> Result<(), AppError> {
    let raw_name = path
        .file_name()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .trim_end_matches([' ', '.']);
    let ext = Path::new(raw_name)
        .extension()
        .and_then(|s| s.to_str())
        .unwrap_or("")
        .to_ascii_lowercase();
    if FORBIDDEN_ARABIC_ARCHIVE_EXTENSIONS.contains(&ext.as_str()) {
        return Err(AppError::Validation(format!(
            "Blocked unsafe executable or script '{}' inside Arabic patch archive.",
            path.display()
        )));
    }
    Ok(())
}

fn infer_patch_archive_kind(src_file: &Path, archive_type: &str) -> String {
    if !archive_type.trim().is_empty() {
        archive_type.trim().to_ascii_lowercase()
    } else {
        src_file
            .extension()
            .and_then(|s| s.to_str())
            .unwrap_or("zip")
            .to_ascii_lowercase()
    }
}

/// Pre-validates an Arabic patch archive/file for Zip-Slip path traversal and
/// forbidden executable/script payloads before modifying any existing files.
pub fn prevalidate_arabic_patch_file(src_file: &Path, archive_type: &str) -> Result<(), AppError> {
    if !src_file.is_file() {
        return Err(AppError::NotFound(format!(
            "Arabic patch file not found: {}",
            src_file.display()
        )));
    }
    let kind = infer_patch_archive_kind(src_file, archive_type);
    match kind.as_str() {
        "pak" | "ucas" | "utoc" | "file" => {
            check_forbidden_arabic_extension(src_file)?;
        }
        "7z" => {
            let mut f = File::open(src_file)?;
            let len = f.metadata()?.len();
            let password = sevenz_rust::Password::empty();
            let reader = sevenz_rust::SevenZReader::new(&mut f, len, password).map_err(|e| {
                AppError::Validation(format!("Failed inspecting .7z Arabic patch archive: {e}"))
            })?;
            for entry in &reader.archive().files {
                let rel = safe_rel_path(entry.name())?;
                if !rel.as_os_str().is_empty() && !entry.is_directory() {
                    check_forbidden_arabic_extension(&rel)?;
                }
            }
        }
        _ => {
            let f = File::open(src_file)?;
            let mut archive = zip::ZipArchive::new(f)?;
            for i in 0..archive.len() {
                let entry = archive.by_index(i)?;
                let rel = safe_rel_path(entry.name())?;
                if !rel.as_os_str().is_empty() && !entry.is_dir() {
                    check_forbidden_arabic_extension(&rel)?;
                }
            }
        }
    }
    Ok(())
}

fn download_patch_file_with_progress(
    url: &str,
    dest_path: &Path,
    label: &str,
    on_progress: Option<&mut dyn FnMut(DownloadProgressEvent)>,
) -> Result<(), AppError> {
    let trimmed = url.trim();
    if !trimmed.starts_with("https://") {
        return Err(AppError::Validation(
            "Arabic patch download URL must use https://".into(),
        ));
    }
    crate::http::download_file_with_progress(
        trimmed,
        dest_path,
        "arabicPatch",
        label,
        None,
        3,
        on_progress,
    )
}

fn extract_patch_file_to_dir(
    src_file: &Path,
    archive_type: &str,
    install_dir: &Path,
    backup_root: &Path,
) -> Result<(Vec<String>, Vec<BackupRecord>), AppError> {
    prevalidate_arabic_patch_file(src_file, archive_type)?;

    let map_perm = |e: std::io::Error, target: &Path| {
        if e.kind() == std::io::ErrorKind::PermissionDenied {
            AppError::AccessDenied(target.to_string_lossy().to_string())
        } else {
            AppError::Io(e)
        }
    };

    std::fs::create_dir_all(install_dir).map_err(|e| map_perm(e, install_dir))?;
    std::fs::create_dir_all(backup_root)?;

    let mut installed_files: Vec<String> = Vec::new();
    let mut backups: Vec<BackupRecord> = Vec::new();

    let mut record_backup = |target: &Path, rel_key: &str| -> Result<(), AppError> {
        if target.is_file() {
            let safe_bak_name = rel_key.replace(['/', '\\', ':'], "_");
            let bak_path = backup_root.join(format!("{safe_bak_name}.bak"));
            if !bak_path.exists() {
                std::fs::copy(target, &bak_path)?;
            }
            backups.push(BackupRecord {
                filename: rel_key.to_string(),
                backup_path: bak_path.to_string_lossy().to_string(),
                target_path: Some(target.to_string_lossy().to_string()),
            });
        }
        Ok(())
    };

    let kind = infer_patch_archive_kind(src_file, archive_type);

    match kind.as_str() {
        "pak" | "ucas" | "utoc" | "file" => {
            let fname = src_file
                .file_name()
                .and_then(|s| s.to_str())
                .ok_or_else(|| AppError::Validation("Invalid patch filename".into()))?;
            let target = install_dir.join(fname);
            record_backup(&target, fname)?;
            std::fs::copy(src_file, &target).map_err(|e| map_perm(e, install_dir))?;
            installed_files.push(target.to_string_lossy().to_string());
        }
        "7z" => {
            let mut perm_denied_path: Option<String> = None;
            let res = sevenz_rust::decompress_file_with_extract_fn(
                src_file,
                install_dir,
                |entry, reader, _dest| {
                    let rel = safe_rel_path(entry.name())
                        .map_err(|e| sevenz_rust::Error::other(e.to_string()))?;
                    let target = install_dir.join(&rel);
                    if entry.is_directory() {
                        if let Err(e) = std::fs::create_dir_all(&target) {
                            if e.kind() == std::io::ErrorKind::PermissionDenied {
                                perm_denied_path = Some(target.to_string_lossy().to_string());
                            }
                            return Err(e.into());
                        }
                    } else {
                        check_forbidden_arabic_extension(&rel)
                            .map_err(|e| sevenz_rust::Error::other(e.to_string()))?;
                        if let Some(parent) = target.parent() {
                            if let Err(e) = std::fs::create_dir_all(parent) {
                                if e.kind() == std::io::ErrorKind::PermissionDenied {
                                    perm_denied_path = Some(parent.to_string_lossy().to_string());
                                }
                                return Err(e.into());
                            }
                        }
                        let rel_str = rel.to_string_lossy().to_string();
                        record_backup(&target, &rel_str)
                            .map_err(|e| sevenz_rust::Error::other(e.to_string()))?;
                        let mut out = match File::create(&target) {
                            Ok(f) => f,
                            Err(e) => {
                                if e.kind() == std::io::ErrorKind::PermissionDenied {
                                    perm_denied_path = Some(target.to_string_lossy().to_string());
                                }
                                return Err(e.into());
                            }
                        };
                        std::io::copy(reader, &mut out)?;
                        installed_files.push(target.to_string_lossy().to_string());
                    }
                    Ok(true)
                },
            );
            if let Err(e) = res {
                if let Some(denied) = perm_denied_path {
                    return Err(AppError::AccessDenied(denied));
                }
                return Err(AppError::Validation(format!(
                    "Failed extracting .7z patch: {e}"
                )));
            }
        }
        _ => {
            let f = File::open(src_file)?;
            let mut archive = zip::ZipArchive::new(f)?;
            for i in 0..archive.len() {
                let mut entry = archive.by_index(i)?;
                let rel = safe_rel_path(entry.name())?;
                if rel.as_os_str().is_empty() {
                    continue;
                }
                let target = install_dir.join(&rel);
                if entry.is_dir() {
                    std::fs::create_dir_all(&target).map_err(|e| map_perm(e, &target))?;
                } else {
                    check_forbidden_arabic_extension(&rel)?;
                    if let Some(parent) = target.parent() {
                        std::fs::create_dir_all(parent).map_err(|e| map_perm(e, parent))?;
                    }
                    let rel_str = rel.to_string_lossy().to_string();
                    record_backup(&target, &rel_str)?;
                    let mut out = File::create(&target).map_err(|e| map_perm(e, &target))?;
                    std::io::copy(&mut entry, &mut out)?;
                    installed_files.push(target.to_string_lossy().to_string());
                }
            }
        }
    }

    Ok((installed_files, backups))
}

#[allow(clippy::too_many_arguments)]
fn install_arabic_patch_from_file_inner(
    patch_key: &str,
    game_name: &str,
    game_root: &Path,
    src_file: &Path,
    archive_type: &str,
    install_subdir: &str,
    version: &str,
    translator: &str,
    backups_dir: &Path,
    check_anticheat: bool,
) -> Result<ArabicPatchManifest, AppError> {
    if !game_root.is_dir() {
        return Err(AppError::NotFound(format!(
            "Game folder not found: {}",
            game_root.display()
        )));
    }
    if check_anticheat {
        let ac = detect_anticheat_for_game(game_name, game_root, game_root);
        if ac.is_hard_blocked() {
            return Err(AppError::AntiCheatBlocked(ac.names.join(", ")));
        }
    }

    let is_single_pak = archive_type.eq_ignore_ascii_case("pak")
        || src_file
            .extension()
            .and_then(|s| s.to_str())
            .map(|e| e.eq_ignore_ascii_case("pak"))
            .unwrap_or(false);

    let install_dir = resolve_arabic_install_dir(game_root, install_subdir, is_single_pak)?;
    let safe_key: String = patch_key
        .chars()
        .map(|c| if c.is_ascii_alphanumeric() || c == '-' || c == '_' { c } else { '_' })
        .collect();
    let backup_root = backups_dir.join("arabic").join(&safe_key);

    let (installed_files, backups) =
        extract_patch_file_to_dir(src_file, archive_type, &install_dir, &backup_root)?;

    Ok(ArabicPatchManifest {
        patch_key: patch_key.to_string(),
        game_name: game_name.to_string(),
        game_root: game_root.to_string_lossy().to_string(),
        install_dir: install_dir.to_string_lossy().to_string(),
        version: version.to_string(),
        translator: translator.to_string(),
        installed_files,
        backups,
        modified_files: Vec::new(),
        steam_app_id: None,
    })
}

#[allow(clippy::too_many_arguments)]
pub fn install_arabic_patch_from_file(
    patch_key: &str,
    game_name: &str,
    game_root: &Path,
    src_file: &Path,
    archive_type: &str,
    install_subdir: &str,
    version: &str,
    translator: &str,
    backups_dir: &Path,
) -> Result<ArabicPatchManifest, AppError> {
    let mut prev_uninstalled = false;
    install_arabic_patch_from_file_with_prev(
        patch_key,
        game_name,
        game_root,
        src_file,
        archive_type,
        install_subdir,
        version,
        translator,
        backups_dir,
        true,
        None,
        &mut prev_uninstalled,
    )
}

#[allow(clippy::too_many_arguments)]
pub fn install_arabic_patch_from_file_with_prev(
    patch_key: &str,
    game_name: &str,
    game_root: &Path,
    src_file: &Path,
    archive_type: &str,
    install_subdir: &str,
    version: &str,
    translator: &str,
    backups_dir: &Path,
    check_anticheat: bool,
    existing_manifest: Option<&ArabicPatchManifest>,
    prev_uninstalled: &mut bool,
) -> Result<ArabicPatchManifest, AppError> {
    if !game_root.is_dir() {
        return Err(AppError::NotFound(format!(
            "Game folder not found: {}",
            game_root.display()
        )));
    }
    if check_anticheat {
        let ac = detect_anticheat_for_game(game_name, game_root, game_root);
        if ac.is_hard_blocked() {
            return Err(AppError::AntiCheatBlocked(ac.names.join(", ")));
        }
    }

    // Validate new archive BEFORE uninstalling any previous local/catalog patch so a bad archive never wipes a working install!
    prevalidate_arabic_patch_file(src_file, archive_type)?;

    if let Some(prev) = existing_manifest {
        if !*prev_uninstalled {
            uninstall_arabic_patch(prev)?;
            *prev_uninstalled = true;
        }
    }

    install_arabic_patch_from_file_inner(
        patch_key,
        game_name,
        game_root,
        src_file,
        archive_type,
        install_subdir,
        version,
        translator,
        backups_dir,
        check_anticheat,
    )
}

pub fn snapshot_game_files(game_root: &Path) -> HashMap<PathBuf, (u64, Option<SystemTime>)> {
    let mut map = HashMap::new();
    for entry in WalkDir::new(game_root)
        .max_depth(8)
        .into_iter()
        .flatten()
    {
        if !entry.file_type().is_file() {
            continue;
        }
        if let Ok(meta) = entry.metadata() {
            map.insert(
                entry.into_path(),
                (meta.len(), meta.modified().ok()),
            );
        }
    }
    map
}

pub fn diff_game_snapshots(
    before: &HashMap<PathBuf, (u64, Option<SystemTime>)>,
    after: &HashMap<PathBuf, (u64, Option<SystemTime>)>,
) -> (Vec<String>, Vec<String>) {
    let mut added = Vec::new();
    let mut modified = Vec::new();
    for (path, after_meta) in after {
        match before.get(path) {
            None => added.push(path.to_string_lossy().to_string()),
            Some(before_meta) if before_meta != after_meta => {
                modified.push(path.to_string_lossy().to_string());
            }
            _ => {}
        }
    }
    added.sort();
    modified.sort();
    (added, modified)
}

pub fn is_installer_archive_type(archive_type: &str) -> bool {
    let kind = archive_type.trim().to_ascii_lowercase();
    kind == "installer" || kind == "exe"
}

fn is_valid_sha256_hex(s: &str) -> bool {
    let t = s.trim();
    t.len() == 64 && t.bytes().all(|b| b.is_ascii_hexdigit())
}

fn parse_version_tuple(name: &str) -> Vec<u32> {
    name.split(|c: char| !c.is_ascii_digit())
        .filter(|s| !s.is_empty())
        .map(|s| s.parse::<u32>().unwrap_or(0))
        .collect()
}

fn find_defender_cli() -> Option<PathBuf> {
    // Prefer newest versioned platform binary on Windows 10/11 (numeric version comparison)
    let platform_root = Path::new(r"C:\ProgramData\Microsoft\Windows Defender\Platform");
    if let Ok(entries) = std::fs::read_dir(platform_root) {
        let mut versions: Vec<(Vec<u32>, PathBuf)> = entries
            .flatten()
            .filter_map(|e| {
                let exe = e.path().join("MpCmdRun.exe");
                if exe.is_file() {
                    let ver = parse_version_tuple(&e.file_name().to_string_lossy());
                    Some((ver, exe))
                } else {
                    None
                }
            })
            .collect();
        versions.sort_by(|a, b| a.0.cmp(&b.0));
        if let Some((_, latest)) = versions.pop() {
            return Some(latest);
        }
    }
    let fallback = PathBuf::from(r"C:\Program Files\Windows Defender\MpCmdRun.exe");
    if fallback.is_file() {
        return Some(fallback);
    }
    None
}

pub fn is_defender_cli_available() -> bool {
    find_defender_cli().is_some()
}

pub fn scan_path_with_defender(target: &Path) -> Result<String, AppError> {
    let mp = find_defender_cli().ok_or_else(|| {
        AppError::Validation(
            "DEFENDER_UNAVAILABLE: Windows Defender CLI (MpCmdRun.exe) was not found — refusing to launch unverified installer."
                .into(),
        )
    })?;

    let mut cmd = Command::new(&mp);
    cmd.arg("-Scan")
        .arg("-ScanType")
        .arg("3")
        .arg("-File")
        .arg(target)
        .arg("-DisableRemediation");
    #[cfg(windows)]
    {
        cmd.creation_flags(CREATE_NO_WINDOW);
    }

    let output = cmd.output().map_err(|e| {
        AppError::Validation(format!(
            "Failed executing Windows Defender scan before launch: {e}"
        ))
    })?;

    let code = output.status.code().unwrap_or(-1);
    match code {
        0 => Ok("clean".into()),
        2 => Err(AppError::Validation(
            "DEFENDER_THREAT: Windows Defender flagged this installer — blocked and deleted for your safety."
                .into(),
        )),
        _ => {
            let stderr = String::from_utf8_lossy(&output.stderr);
            let stdout = String::from_utf8_lossy(&output.stdout);
            let detail = if !stderr.trim().is_empty() {
                stderr.trim().to_string()
            } else {
                stdout.trim().to_string()
            };
            Err(AppError::Validation(format!(
                "DEFENDER_UNAVAILABLE: Windows Defender scan did not pass (exit code {code}) — installer blocked. {detail}"
            )))
        }
    }
}

fn resolve_staged_installer_exe(
    staged_dir: &Path,
    specified_rel: Option<&str>,
) -> Result<PathBuf, AppError> {
    if let Some(raw) = specified_rel {
        let trimmed = raw.trim();
        if !trimmed.is_empty() {
            let rel = safe_rel_path(trimmed)?;
            let is_exe = rel
                .extension()
                .and_then(|s| s.to_str())
                .map(|e| e.eq_ignore_ascii_case("exe"))
                .unwrap_or(false);
            if !is_exe {
                return Err(AppError::Validation(format!(
                    "installerExe must point to a .exe file: {trimmed}"
                )));
            }
            let full = staged_dir.join(&rel);
            if !full.is_file() {
                return Err(AppError::NotFound(format!(
                    "Configured installer executable not found in archive: {trimmed}"
                )));
            }
            return Ok(full);
        }
    }

    let mut exes: Vec<PathBuf> = WalkDir::new(staged_dir)
        .max_depth(3)
        .into_iter()
        .flatten()
        .filter(|e| e.file_type().is_file())
        .map(|e| e.into_path())
        .filter(|p| {
            p.extension()
                .and_then(|s| s.to_str())
                .map(|e| e.eq_ignore_ascii_case("exe"))
                .unwrap_or(false)
        })
        .collect();

    if exes.len() == 1 {
        Ok(exes.remove(0))
    } else if exes.is_empty() {
        Err(AppError::Validation(
            "No .exe installer found inside the downloaded archive.".into(),
        ))
    } else {
        Err(AppError::Validation(
            "Multiple .exe files found in archive — installerExe must be specified in manifest.json."
                .into(),
        ))
    }
}

fn short_installer_dir_key(id: &str) -> String {
    let mut hasher = Sha256::new();
    hasher.update(id.as_bytes());
    let hex_str = hex::encode(hasher.finalize());
    hex_str[..8].to_string()
}

fn strip_staged_prefix(
    specified_rel: Option<&str>,
    stripped_root: Option<&str>,
) -> Option<String> {
    let raw = specified_rel?.trim();
    if raw.is_empty() {
        return None;
    }
    let norm = raw.replace('\\', "/");
    let norm = norm.trim_start_matches("./");
    if let Some(root) = stripped_root {
        let prefix = format!("{root}/");
        if norm.len() > prefix.len()
            && norm[..prefix.len()].eq_ignore_ascii_case(&prefix)
        {
            return Some(norm[prefix.len()..].to_string());
        }
    }
    Some(norm.to_string())
}

/// Extracts an installer ZIP archive into `staging_dir`.
///
/// When every file in the ZIP lives under a single common top-level wrapper folder
/// (for example `Ni.no.Kuni...v2026.11.22.1/Ni.no.Kuni...exe`), strips that redundant
/// wrapper folder during staging to stay well under Windows' 260-character `MAX_PATH`
/// limit, and returns `Ok(Some(wrapper_name))` so `installerExe` can be resolved cleanly.
fn extract_zip_to_staging(src_zip: &Path, staging_dir: &Path) -> Result<Option<String>, AppError> {
    std::fs::create_dir_all(staging_dir)?;
    let f = File::open(src_zip)?;
    let mut archive = zip::ZipArchive::new(f)?;

    let mut common_root: Option<String> = None;
    let mut can_strip_root = true;
    let mut saw_file = false;

    for i in 0..archive.len() {
        let entry = archive.by_index(i)?;
        let rel = safe_rel_path(entry.name())?;
        if entry.is_dir() || rel.as_os_str().is_empty() {
            continue;
        }
        saw_file = true;
        let comps: Vec<String> = rel
            .components()
            .filter_map(|c| match c {
                Component::Normal(os) => Some(os.to_string_lossy().to_string()),
                _ => None,
            })
            .collect();
        if comps.len() < 2 {
            can_strip_root = false;
        } else if let Some(ref existing) = common_root {
            if !existing.eq_ignore_ascii_case(&comps[0]) {
                can_strip_root = false;
            }
        } else {
            common_root = Some(comps[0].clone());
        }
    }

    let stripped_root = if saw_file && can_strip_root {
        common_root
    } else {
        None
    };

    for i in 0..archive.len() {
        let mut entry = archive.by_index(i)?;
        let rel = safe_rel_path(entry.name())?;
        let effective_rel: PathBuf = if stripped_root.is_some() {
            let mut comps = rel.components();
            let _ = comps.next();
            comps.as_path().to_path_buf()
        } else {
            rel
        };
        if effective_rel.as_os_str().is_empty() {
            continue;
        }
        let target = staging_dir.join(&effective_rel);
        if entry.is_dir() {
            std::fs::create_dir_all(&target)?;
        } else {
            if let Some(parent) = target.parent() {
                std::fs::create_dir_all(parent)?;
            }
            let mut out = File::create(&target)?;
            std::io::copy(&mut entry, &mut out)?;
        }
    }
    Ok(stripped_root)
}

#[derive(Debug, Default, Clone)]
pub struct TaribConfig {
    pub install_subdir: String,
    pub check_files: Vec<String>,
    pub process_names: Vec<String>,
    pub done_message: Option<String>,
    pub note: Option<String>,
    pub has_unsupported_hooks: bool,
}

fn unescape_tarib_text(raw: &str) -> String {
    raw.replace("\\r\\n", "\n")
        .replace("\\n", "\n")
        .replace("\\t", "\t")
        .trim()
        .to_string()
}

pub fn parse_tarib_config(raw: &str) -> TaribConfig {
    // Strict allowlist of strictly passive metadata / display / detection keys in `config.ini`.
    // Any non-empty key outside this list (e.g. `UeMerge`, `UeAesKey`, `RemoveDirs`, `IniFile`,
    // `IniValues`, `KeepExisting`, `RuntimeFiles`, `RequireSizes`, `NeedFiles`, `OtherVersion*`,
    // `Prereq*`, `Downloads`, `ListFileAdd`, `UnityPrefs*`, `Beth*`, `TwMerge`, `KleiModEnable`,
    // `EmlCleanup`, etc.) marks `has_unsupported_hooks = true` so the verified `Tarib_Installer.exe`
    // handles the installation properly.
    const PASSIVE_META_KEYS: &[&str] = &[
        "brand",
        "gamename",
        "subtitle",
        "note",
        "donemessage",
        "donemessagemanual",
        "steamappid",
        "gogid",
        "foldernames",
        "checkfiles",
        "checkfilesnoexe",
        "processnames",
        "siteslug",
        "installsubdir",
        "markerfile",
        "modversion",
        "supportreport",
        "backuporiginals",
        "ownedfolder",
        "ownedfolders",
        "ownedpaths",
    ];

    let mut cfg = TaribConfig::default();
    let clean = raw.trim_start_matches('\u{FEFF}');
    for line in clean.lines() {
        let trimmed = line.trim();
        if trimmed.is_empty() || trimmed.starts_with('#') || trimmed.starts_with(';') {
            continue;
        }
        let Some((k_raw, v_raw)) = trimmed.split_once('=') else {
            continue;
        };
        let key = k_raw.trim().to_ascii_lowercase();
        let val = v_raw.trim();
        match key.as_str() {
            "installsubdir" => {
                // Environment-variable or templated install paths (e.g. `%USERPROFILE%\AppData\...`)
                // must be handled by the external installer rather than joined under `game_root`.
                if val.contains('%') || val.contains('{') || val.contains(':') {
                    cfg.has_unsupported_hooks = true;
                }
                cfg.install_subdir = val.to_string();
            }
            "checkfiles" => {
                cfg.check_files = val
                    .split(';')
                    .map(str::trim)
                    .filter(|s| !s.is_empty())
                    .map(|s| s.to_string())
                    .collect();
            }
            "processnames" => {
                cfg.process_names = val
                    .split(';')
                    .map(str::trim)
                    .filter(|s| !s.is_empty())
                    .map(|s| s.to_string())
                    .collect();
            }
            "donemessage" => {
                let text = unescape_tarib_text(val);
                if !text.is_empty() {
                    cfg.done_message = Some(text);
                }
            }
            "note" => {
                let text = unescape_tarib_text(val);
                if !text.is_empty() {
                    cfg.note = Some(text);
                }
            }
            other => {
                if !val.is_empty() && !PASSIVE_META_KEYS.contains(&other) {
                    cfg.has_unsupported_hooks = true;
                }
            }
        }
    }
    cfg
}

fn read_u32_le<R: Read>(r: &mut R) -> Result<u32, AppError> {
    let mut buf = [0u8; 4];
    r.read_exact(&mut buf)?;
    Ok(u32::from_le_bytes(buf))
}

fn read_u64_le<R: Read>(r: &mut R) -> Result<u64, AppError> {
    let mut buf = [0u8; 8];
    r.read_exact(&mut buf)?;
    Ok(u64::from_le_bytes(buf))
}

/// Extracts the single `.tarib` data file from an installer ZIP archive WITHOUT ever touching
/// or extracting any `.exe` files.
fn extract_tarib_from_installer_zip(
    zip_path: &Path,
    tarib_out_path: &Path,
) -> Result<bool, AppError> {
    let f = File::open(zip_path)?;
    let mut archive = zip::ZipArchive::new(f)?;
    let mut tarib_indices: Vec<usize> = Vec::new();
    for i in 0..archive.len() {
        let entry = archive.by_index(i)?;
        if entry.is_dir() {
            continue;
        }
        if entry.name().to_ascii_lowercase().ends_with(".tarib") {
            tarib_indices.push(i);
        }
    }
    if tarib_indices.len() != 1 {
        return Ok(false);
    }
    let mut tarib_entry = archive.by_index(tarib_indices[0])?;
    if let Some(parent) = tarib_out_path.parent() {
        std::fs::create_dir_all(parent)?;
    }
    let mut out = File::create(tarib_out_path)?;
    std::io::copy(&mut tarib_entry, &mut out)?;
    Ok(true)
}

/// Parses an unencrypted `TARIBDAT` v1 container (`config.ini` + `payload.zip`).
/// Returns `Ok(None)` if the container is not `TARIBDAT` v1 or requires special installer hooks.
pub fn parse_tarib_container(
    tarib_path: &Path,
    payload_zip_out: &Path,
) -> Result<Option<(TaribConfig, PathBuf)>, AppError> {
    const MAX_TARIB_ENTRIES: u32 = 64;
    const MAX_NAME_LEN: usize = 512;
    const MAX_CONFIG_BYTES: u64 = 256 * 1024;

    let mut f = File::open(tarib_path)?;
    let file_len = f.metadata()?.len();
    if file_len < 16 {
        return Ok(None);
    }

    let mut magic = [0u8; 8];
    f.read_exact(&mut magic)?;
    if &magic != b"TARIBDAT" {
        return Ok(None);
    }
    let version = read_u32_le(&mut f)?;
    if version != 1 {
        return Ok(None);
    }
    let count = read_u32_le(&mut f)?;
    if count == 0 || count > MAX_TARIB_ENTRIES {
        return Ok(None);
    }

    let mut config_span: Option<(u64, u64)> = None;
    let mut payload_span: Option<(u64, u64)> = None;

    for _ in 0..count {
        let name_len = read_u32_le(&mut f)? as usize;
        if name_len == 0 || name_len > MAX_NAME_LEN {
            return Ok(None);
        }
        let mut name_buf = vec![0u8; name_len];
        f.read_exact(&mut name_buf)?;
        let name = match String::from_utf8(name_buf) {
            Ok(s) => s,
            Err(_) => return Ok(None),
        };
        let offset = read_u64_le(&mut f)?;
        let size = read_u64_le(&mut f)?;
        let Some(end) = offset.checked_add(size) else {
            return Ok(None);
        };
        if end > file_len {
            return Ok(None);
        }
        let low = name.trim().to_ascii_lowercase();
        if low == "config.ini" {
            config_span = Some((offset, size));
        } else if low == "payload.zip" {
            payload_span = Some((offset, size));
        } else if low != "cover.jpg" && low != "logo.png" {
            // Extra container payloads (such as `prereq.zip`) require the external installer
            return Ok(None);
        }
    }

    let (Some((cfg_ofs, cfg_sz)), Some((pay_ofs, pay_sz))) = (config_span, payload_span) else {
        return Ok(None);
    };
    if cfg_sz > MAX_CONFIG_BYTES || pay_sz == 0 {
        return Ok(None);
    }

    f.seek(SeekFrom::Start(cfg_ofs))?;
    let mut cfg_bytes = vec![0u8; cfg_sz as usize];
    f.read_exact(&mut cfg_bytes)?;
    let cfg_str = String::from_utf8_lossy(&cfg_bytes);
    let config = parse_tarib_config(&cfg_str);
    if config.has_unsupported_hooks {
        return Ok(None);
    }

    f.seek(SeekFrom::Start(pay_ofs))?;
    if let Some(parent) = payload_zip_out.parent() {
        std::fs::create_dir_all(parent)?;
    }
    let mut out = File::create(payload_zip_out)?;
    let mut limited = f.take(pay_sz);
    std::io::copy(&mut limited, &mut out)?;
    Ok(Some((config, payload_zip_out.to_path_buf())))
}

/// Returns `true` when `payload.zip` contains only direct game data files (no special
/// binary-patcher folders like `tarib_ue/` or `_tarib_me3/`, no binary/delta patches like
/// `.tarib_patch` / `.tarib` / `.tarib_append` / `.tpatch` / `.asrpatch` / `.xdelta`,
/// no archive-injection paths like `core.psarc/`, and no runnable scripts/exes).
pub fn is_payload_zip_native_eligible(payload_zip_path: &Path) -> Result<bool, AppError> {
    const BLOCKED_NATIVE_EXTS: &[&str] = &[
        ".exe", ".bat", ".cmd", ".ps1", ".vbs", ".vbe", ".js", ".jse", ".wsf", ".wsh", ".scr",
        ".msi", ".com", ".pif", ".hta", ".reg", ".tpatch", ".asrpatch", ".patch", ".xdelta",
        ".vcdiff", ".bps", ".ips",
    ];
    let f = File::open(payload_zip_path)?;
    let mut archive = match zip::ZipArchive::new(f) {
        Ok(a) => a,
        Err(_) => return Ok(false),
    };
    let mut file_count = 0usize;
    for i in 0..archive.len() {
        let entry = archive.by_index(i)?;
        let rel = safe_rel_path(entry.name())?;
        if rel.as_os_str().is_empty() {
            continue;
        }
        let norm = rel.to_string_lossy().replace('\\', "/").to_ascii_lowercase();
        let parts: Vec<&str> = norm.split('/').filter(|s| !s.is_empty()).collect();
        let dir_parts = if entry.is_dir() {
            &parts[..]
        } else {
            &parts[..parts.len().saturating_sub(1)]
        };

        // Any special patcher directory (e.g. `tarib_ue/`, `tarib_unity/`, `tarib_ue3/`,
        // `_tarib_me3/`, or archive-container dir like `core.psarc/`) requires the external installer
        if dir_parts.iter().any(|d| {
            d.starts_with("tarib_") || d.starts_with("_tarib") || d.ends_with(".psarc")
        }) {
            return Ok(false);
        }

        if !entry.is_dir() {
            let file_name = parts.last().copied().unwrap_or("");
            let ext = file_name.rsplit_once('.').map(|(_, e)| format!(".{e}"));
            if let Some(ref e) = ext {
                if e == ".tarib"
                    || e.starts_with(".tarib")
                    || BLOCKED_NATIVE_EXTS.contains(&e.as_str())
                {
                    return Ok(false);
                }
            }
            file_count += 1;
        }
    }
    Ok(file_count > 0)
}

/// Computes the SHA-256 of the target installer `.exe` inside a ZIP archive purely in memory
/// (without extracting or writing the `.exe` to disk).
fn hash_zip_inner_exe(zip_path: &Path, specified_rel: Option<&str>) -> Result<String, AppError> {
    let f = File::open(zip_path)?;
    let mut archive = zip::ZipArchive::new(f)?;

    // Validate all archive paths up front against zip-slip
    let mut entries_info: Vec<(usize, String, usize)> = Vec::new();
    for i in 0..archive.len() {
        let entry = archive.by_index(i)?;
        let rel = safe_rel_path(entry.name())?;
        if entry.is_dir() || rel.as_os_str().is_empty() {
            continue;
        }
        let depth = rel.components().count();
        let norm = rel.to_string_lossy().replace('\\', "/");
        entries_info.push((i, norm, depth));
    }

    let target_idx = if let Some(raw) = specified_rel.map(str::trim).filter(|s| !s.is_empty()) {
        let rel = safe_rel_path(raw)?;
        let is_exe = rel
            .extension()
            .and_then(|s| s.to_str())
            .map(|e| e.eq_ignore_ascii_case("exe"))
            .unwrap_or(false);
        if !is_exe {
            return Err(AppError::Validation(format!(
                "installerExe must point to a .exe file: {raw}"
            )));
        }
        let want = rel.to_string_lossy().replace('\\', "/");
        entries_info
            .iter()
            .find(|(_, norm, _)| norm.eq_ignore_ascii_case(&want))
            .map(|(i, _, _)| *i)
            .ok_or_else(|| {
                AppError::NotFound(format!(
                    "Configured installer executable not found in archive: {raw}"
                ))
            })?
    } else {
        let exes: Vec<usize> = entries_info
            .iter()
            .filter(|(_, norm, depth)| {
                *depth <= 3 && norm.to_ascii_lowercase().ends_with(".exe")
            })
            .map(|(i, _, _)| *i)
            .collect();
        if exes.len() == 1 {
            exes[0]
        } else if exes.is_empty() {
            return Err(AppError::Validation(
                "No .exe installer found inside the downloaded archive.".into(),
            ));
        } else {
            return Err(AppError::Validation(
                "Multiple .exe files found in archive — installerExe must be specified in manifest.json."
                    .into(),
            ));
        }
    };

    let mut entry = archive.by_index(target_idx)?;
    let mut hasher = Sha256::new();
    let mut buf = [0u8; 65536];
    loop {
        let n = entry.read(&mut buf)?;
        if n == 0 {
            break;
        }
        hasher.update(&buf[..n]);
    }
    Ok(hex::encode_upper(hasher.finalize()))
}

fn short_hash(h: &str) -> &str {
    h.get(..8).unwrap_or(h)
}

/// Verifies a downloaded external installer file/archive before extraction or launch.
///
/// - For direct `.exe` downloads: requires an exact SHA-256 match against `expected_exe_sha`
///   and/or `expected_archive_sha`.
/// - For `.zip` archives with a pinned `installerExeSha256`: verifies the inner `.exe` SHA-256
///   directly in memory without writing the `.exe` to disk. This lets upstream `.tarib`
///   translation data updates work seamlessly without breaking users, while still blocking any
///   modified or tampered installer executable.
/// - For `.zip` archives without `installerExeSha256`: enforces an exact outer archive SHA-256 match.
fn verify_installer_download(
    dl_path: &Path,
    dl_lower: &str,
    expected_archive_sha: Option<&str>,
    expected_exe_sha: Option<&str>,
    installer_exe: Option<&str>,
) -> Result<String, AppError> {
    let actual_archive_sha = sha256_file(dl_path)?;

    if dl_lower.ends_with(".exe") {
        let required = expected_exe_sha.or(expected_archive_sha).ok_or_else(|| {
            AppError::Validation(
                "External installer blocked: a valid 64-character SHA-256 checksum is mandatory."
                    .into(),
            )
        })?;
        if !actual_archive_sha.eq_ignore_ascii_case(required) {
            return Err(AppError::Validation(format!(
                "SHA-256 mismatch for external installer download — file deleted for your safety (expected {}..., got {}...).",
                short_hash(required),
                short_hash(&actual_archive_sha)
            )));
        }
        if let (Some(exp_exe), Some(exp_arc)) = (expected_exe_sha, expected_archive_sha) {
            if !exp_exe.eq_ignore_ascii_case(exp_arc)
                && !actual_archive_sha.eq_ignore_ascii_case(exp_arc)
            {
                return Err(AppError::Validation(format!(
                    "SHA-256 mismatch for external installer download — file deleted for your safety (expected {}..., got {}...).",
                    short_hash(exp_arc),
                    short_hash(&actual_archive_sha)
                )));
            }
        }
        return Ok(actual_archive_sha);
    }

    if dl_lower.ends_with(".zip") {
        if let Some(exp_exe) = expected_exe_sha {
            let actual_inner_exe_sha = hash_zip_inner_exe(dl_path, installer_exe)?;
            if !actual_inner_exe_sha.eq_ignore_ascii_case(exp_exe) {
                return Err(AppError::Validation(format!(
                    "SHA-256 mismatch for installer executable inside archive — file deleted for your safety (expected {}..., got {}...).",
                    short_hash(exp_exe),
                    short_hash(&actual_inner_exe_sha)
                )));
            }
            return Ok(actual_archive_sha);
        }

        let exp_arc = expected_archive_sha.ok_or_else(|| {
            AppError::Validation(
                "External installer blocked: a valid 64-character SHA-256 checksum is mandatory."
                    .into(),
            )
        })?;
        if !actual_archive_sha.eq_ignore_ascii_case(exp_arc) {
            return Err(AppError::Validation(format!(
                "SHA-256 mismatch for external installer download — file deleted for your safety (expected {}..., got {}...).",
                short_hash(exp_arc),
                short_hash(&actual_archive_sha)
            )));
        }
        return Ok(actual_archive_sha);
    }

    Err(AppError::Validation(format!(
        "Unsupported external installer container format: {dl_lower}"
    )))
}

fn check_tarib_processes_running(process_names: &[String]) -> Option<String> {
    if process_names.is_empty() {
        return None;
    }
    let wanted: Vec<String> = process_names
        .iter()
        .map(|s| {
            s.trim()
                .trim_end_matches(".exe")
                .trim_end_matches(".EXE")
                .to_ascii_lowercase()
        })
        .filter(|s| !s.is_empty())
        .collect();
    if wanted.is_empty() {
        return None;
    }
    let mut sys = System::new();
    sys.refresh_processes(ProcessesToUpdate::All, true);
    for proc in sys.processes().values() {
        let pname = proc.name().to_string_lossy().to_ascii_lowercase();
        let stem = pname.strip_suffix(".exe").unwrap_or(&pname);
        if wanted.iter().any(|w| w == stem) {
            return Some(proc.name().to_string_lossy().to_string());
        }
    }
    None
}

/// Attempts to install a verified installer ZIP natively from its `.tarib` (`TARIBDAT`) payload
/// without ever extracting or executing `Tarib_Installer.exe`.
/// Returns `Ok(None)` if the package is not a direct-extractable `.tarib` so the caller can
/// fall back to the verified external installer path.
#[allow(clippy::too_many_arguments)]
pub fn try_install_tarib_from_verified_zip(
    dl_path: &Path,
    entry: &ArabicPatchEntry,
    game_root: &Path,
    backups_dir: &Path,
    work_dir: &Path,
    actual_archive_sha: &str,
) -> Result<Option<ArabicInstallerLaunchResult>, AppError> {
    let mut prev_uninstalled = false;
    try_install_tarib_from_verified_zip_with_prev(
        dl_path,
        entry,
        game_root,
        backups_dir,
        work_dir,
        actual_archive_sha,
        None,
        &mut prev_uninstalled,
    )
}

#[allow(clippy::too_many_arguments)]
fn try_install_tarib_from_verified_zip_with_prev(
    dl_path: &Path,
    entry: &ArabicPatchEntry,
    game_root: &Path,
    backups_dir: &Path,
    work_dir: &Path,
    actual_archive_sha: &str,
    existing_manifest: Option<&ArabicPatchManifest>,
    prev_uninstalled: &mut bool,
) -> Result<Option<ArabicInstallerLaunchResult>, AppError> {
    if !game_root.is_dir() {
        return Ok(None);
    }

    let tarib_tmp = work_dir.join("native_payload.tarib");
    let payload_zip_tmp = work_dir.join("native_payload.zip");
    let _ = std::fs::remove_file(&tarib_tmp);
    let _ = std::fs::remove_file(&payload_zip_tmp);

    let cleanup = || {
        let _ = std::fs::remove_file(&tarib_tmp);
        let _ = std::fs::remove_file(&payload_zip_tmp);
    };

    let has_tarib = match extract_tarib_from_installer_zip(dl_path, &tarib_tmp) {
        Ok(b) => b,
        Err(_) => {
            cleanup();
            return Ok(None);
        }
    };
    if !has_tarib {
        cleanup();
        return Ok(None);
    }

    let parsed = match parse_tarib_container(&tarib_tmp, &payload_zip_tmp) {
        Ok(Some(p)) => p,
        Ok(None) | Err(_) => {
            cleanup();
            return Ok(None);
        }
    };
    let (config, payload_zip) = parsed;

    let eligible = match is_payload_zip_native_eligible(&payload_zip) {
        Ok(b) => b,
        Err(e) => {
            cleanup();
            return Err(e);
        }
    };
    if !eligible {
        cleanup();
        return Ok(None);
    }

    if let Some(running) = check_tarib_processes_running(&config.process_names) {
        cleanup();
        return Err(AppError::GameRunning(running));
    }

    // If `CheckFiles` is specified in `config.ini`, confirm at least one expected game file
    // exists inside `game_root` before extracting natively; otherwise fall back to the external
    // installer so it can auto-detect or prompt the user for the correct game folder.
    if !config.check_files.is_empty() {
        let any_found = config.check_files.iter().any(|cf| {
            safe_rel_path(cf)
                .map(|rel| !rel.as_os_str().is_empty() && game_root.join(&rel).exists())
                .unwrap_or(false)
        });
        if !any_found {
            cleanup();
            return Ok(None);
        }
    }

    // If `InstallSubdir` points to a game subdirectory (e.g. `Split\Content\Paks`), ensure at
    // least its top-level game folder exists inside `game_root`; otherwise fall back to the
    // external installer so it can auto-locate or validate the exact game root.
    let trimmed_sub = config.install_subdir.trim();
    if !trimmed_sub.is_empty() {
        if let Ok(rel_sub) = safe_rel_path(trimmed_sub) {
            if let Some(first_comp) = rel_sub.components().next() {
                if !game_root.join(first_comp).exists() {
                    cleanup();
                    return Ok(None);
                }
            }
        }
    }

    let install_dir = resolve_arabic_install_dir(game_root, &config.install_subdir, false)
        .inspect_err(|_| cleanup())?;

    // Only uninstall a previous version AFTER download, verification, and target folder checks pass.
    if let Some(prev) = existing_manifest {
        if !*prev_uninstalled {
            uninstall_arabic_patch(prev).inspect_err(|_| cleanup())?;
            *prev_uninstalled = true;
        }
    }

    let safe_key: String = entry
        .id
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '_' {
                c
            } else {
                '_'
            }
        })
        .collect();
    let backup_root = backups_dir.join("arabic").join(&safe_key);

    let extract_res = extract_patch_file_to_dir(&payload_zip, "zip", &install_dir, &backup_root);
    cleanup();
    let (installed_files, backups) = extract_res?;

    let manifest = ArabicPatchManifest {
        patch_key: entry.id.clone(),
        game_name: entry.name.clone(),
        game_root: game_root.to_string_lossy().to_string(),
        install_dir: install_dir.to_string_lossy().to_string(),
        version: entry.version.clone(),
        translator: entry.translator.clone(),
        installed_files,
        backups,
        modified_files: Vec::new(),
        steam_app_id: entry.steam_app_id.clone(),
    };

    Ok(Some(ArabicInstallerLaunchResult {
        patch_key: entry.id.clone(),
        launched_exe: String::new(),
        archive_sha256: actual_archive_sha.to_string(),
        exe_sha256: String::new(),
        defender_status: "not_needed_native".into(),
        install_mode: "native_tarib".into(),
        done_message: config.done_message.or(config.note),
        manifest: Some(manifest),
    }))
}

pub fn run_arabic_installer_from_catalog(
    entry: &ArabicPatchEntry,
    game_root: Option<&Path>,
    backups_dir: &Path,
    cache_dir: &Path,
) -> Result<ArabicInstallerLaunchResult, AppError> {
    let mut prev_uninstalled = false;
    run_arabic_installer_from_catalog_with_prev(
        entry,
        game_root,
        backups_dir,
        cache_dir,
        None,
        &mut prev_uninstalled,
    )
}

pub fn run_arabic_installer_from_catalog_with_prev(
    entry: &ArabicPatchEntry,
    game_root: Option<&Path>,
    backups_dir: &Path,
    cache_dir: &Path,
    existing_manifest: Option<&ArabicPatchManifest>,
    prev_uninstalled: &mut bool,
) -> Result<ArabicInstallerLaunchResult, AppError> {
    run_arabic_installer_from_catalog_with_progress(
        entry,
        game_root,
        backups_dir,
        cache_dir,
        existing_manifest,
        prev_uninstalled,
        None,
    )
}

pub fn run_arabic_installer_from_catalog_with_progress(
    entry: &ArabicPatchEntry,
    game_root: Option<&Path>,
    backups_dir: &Path,
    cache_dir: &Path,
    existing_manifest: Option<&ArabicPatchManifest>,
    prev_uninstalled: &mut bool,
    on_progress: Option<&mut dyn FnMut(DownloadProgressEvent)>,
) -> Result<ArabicInstallerLaunchResult, AppError> {
    if !is_installer_archive_type(&entry.archive_type) {
        return Err(AppError::Validation(
            "This entry is not marked as an external installer.".into(),
        ));
    }

    // Security gate 1: mandatory 64-hex SHA-256 hash pinning (either installerExeSha256 or archive sha256)
    let expected_archive_sha = match entry.sha256.as_deref().map(str::trim) {
        Some(t) if !t.is_empty() => {
            if !is_valid_sha256_hex(t) {
                return Err(AppError::Validation(
                    "Invalid sha256 format in manifest.json.".into(),
                ));
            }
            Some(t)
        }
        _ => None,
    };

    let expected_exe_sha = match entry.installer_exe_sha256.as_deref().map(str::trim) {
        Some(t) if !t.is_empty() => {
            if !is_valid_sha256_hex(t) {
                return Err(AppError::Validation(
                    "Invalid installerExeSha256 format in manifest.json.".into(),
                ));
            }
            Some(t)
        }
        _ => None,
    };

    if expected_archive_sha.is_none() && expected_exe_sha.is_none() {
        return Err(AppError::Validation(
            "External installer blocked: a valid 64-character SHA-256 checksum is mandatory."
                .into(),
        ));
    }

    // Use compact deterministic folder names (`ai/<8-hex>/s`) and a short download filename
    // so long upstream launcher paths stay well under Windows' 260-character MAX_PATH limit.
    let short_key = short_installer_dir_key(&entry.id);
    let work_dir = cache_dir.join("ai").join(&short_key);
    let staged_dir = work_dir.join("s");
    let _ = std::fs::remove_dir_all(&staged_dir);
    std::fs::create_dir_all(&work_dir)?;

    let dl_name = entry
        .download_url
        .rsplit('/')
        .next()
        .filter(|s| !s.is_empty() && !s.contains('?'))
        .map(|s| s.to_string())
        .unwrap_or_else(|| format!("{short_key}.zip"));
    let safe_dl_name = safe_rel_path(&dl_name)?;
    let dl_lower = dl_name.to_ascii_lowercase();
    let compact_dl_name = if dl_lower.ends_with(".exe") {
        "pkg.exe"
    } else {
        "pkg.zip"
    };
    let dl_path = work_dir.join(compact_dl_name);

    download_patch_file_with_progress(&entry.download_url, &dl_path, &entry.name, on_progress)?;

    // Stage into isolated temp directory (never into game folder)

    // Security gate 2: verify installer SHA-256 before extracting anything to disk.
    // For ZIP packages with `installerExeSha256`, verifies the inner `.exe` in memory so upstream
    // `.tarib` translation updates keep working seamlessly while rejecting any modified `.exe`.
    let actual_archive_sha = match verify_installer_download(
        &dl_path,
        &dl_lower,
        expected_archive_sha,
        expected_exe_sha,
        entry.installer_exe.as_deref(),
    ) {
        Ok(sha) => sha,
        Err(e) => {
            let _ = std::fs::remove_file(&dl_path);
            return Err(e);
        }
    };

    // Fast, Defender-free path: if this installer ZIP contains a direct-extractable `.tarib`
    // (`TARIBDAT`) payload and we have the game folder, extract the localization files natively
    // in Rust WITHOUT ever extracting or executing `Tarib_Installer.exe`.
    if dl_lower.ends_with(".zip") {
        if let Some(root) = game_root.filter(|r| r.is_dir()) {
            match try_install_tarib_from_verified_zip_with_prev(
                &dl_path,
                entry,
                root,
                backups_dir,
                &work_dir,
                &actual_archive_sha,
                existing_manifest,
                prev_uninstalled,
            ) {
                Ok(Some(native_result)) => {
                    let _ = std::fs::remove_file(&dl_path);
                    return Ok(native_result);
                }
                Ok(None) => {
                    // Requires custom patcher logic inside the external installer — fall through
                }
                Err(e) => {
                    let _ = std::fs::remove_file(&dl_path);
                    return Err(e);
                }
            }
        }
    }

    let stage_res: Result<Option<String>, AppError> = if dl_lower.ends_with(".exe") {
        std::fs::create_dir_all(&staged_dir)
            .map_err(AppError::Io)
            .and_then(|_| {
                let target = staged_dir.join(&safe_dl_name);
                std::fs::copy(&dl_path, &target)?;
                Ok(None)
            })
    } else if dl_lower.ends_with(".zip") {
        extract_zip_to_staging(&dl_path, &staged_dir)
    } else {
        Err(AppError::Validation(format!(
            "Unsupported external installer container format: {dl_name}"
        )))
    };
    let _ = std::fs::remove_file(&dl_path);
    let stripped_root = match stage_res {
        Ok(root) => root,
        Err(e) => {
            let _ = std::fs::remove_dir_all(&staged_dir);
            return Err(e);
        }
    };

    // Resolve the exact .exe to launch (accounting for any stripped single wrapper folder)
    let effective_installer_exe =
        strip_staged_prefix(entry.installer_exe.as_deref(), stripped_root.as_deref());
    let exe_path =
        match resolve_staged_installer_exe(&staged_dir, effective_installer_exe.as_deref()) {
            Ok(p) => p,
            Err(e) => {
                let _ = std::fs::remove_dir_all(&staged_dir);
                return Err(e);
            }
        };

    // Security gate 3: optional pinned SHA-256 of the inner .exe itself
    let actual_exe_sha = match sha256_file(&exe_path) {
        Ok(h) => h,
        Err(AppError::Io(e)) if e.raw_os_error() == Some(225) => {
            let _ = std::fs::remove_dir_all(&staged_dir);
            return Err(AppError::Validation(
                "DEFENDER_THREAT: Windows Defender real-time protection blocked reading this installer."
                    .into(),
            ));
        }
        Err(e) => {
            let _ = std::fs::remove_dir_all(&staged_dir);
            return Err(e);
        }
    };
    if let Some(ref expected_exe_sha) = entry.installer_exe_sha256 {
        let t = expected_exe_sha.trim();
        if !t.is_empty() && !actual_exe_sha.eq_ignore_ascii_case(t) {
            let _ = std::fs::remove_dir_all(&staged_dir);
            return Err(AppError::Validation(
                "SHA-256 mismatch for extracted installer executable — deleted for your safety."
                    .into(),
            ));
        }
    }

    // Security gate 4: mandatory Windows Defender scan on the entire staged folder before launch
    let defender_status = match scan_path_with_defender(&staged_dir) {
        Ok(status) => status,
        Err(e) => {
            let _ = std::fs::remove_dir_all(&staged_dir);
            return Err(e);
        }
    };

    // All security gates passed — remove any previously tracked patch right before launching
    if let Some(prev) = existing_manifest {
        if !*prev_uninstalled {
            if let Err(e) = uninstall_arabic_patch(prev) {
                let _ = std::fs::remove_dir_all(&staged_dir);
                return Err(e);
            }
            *prev_uninstalled = true;
        }
    }

    // Snapshot game folder right before launching external installer so we can track & uninstall added files
    let before_snap = game_root
        .filter(|r| r.is_dir())
        .map(snapshot_game_files);

    // Launch with normal user privileges (no silent admin elevation) and wait until installer closes
    let mut cmd = Command::new(&exe_path);
    if let Some(parent) = exe_path.parent() {
        cmd.current_dir(parent);
    }
    let mut child = cmd.spawn().map_err(|e| {
        if e.raw_os_error() == Some(225) {
            let _ = std::fs::remove_dir_all(&staged_dir);
            return AppError::Validation(
                "DEFENDER_THREAT: Windows Defender real-time protection blocked launching this installer."
                    .into(),
            );
        }
        AppError::Validation(format!(
            "Failed launching verified Arabic installer: {e}"
        ))
    })?;
    let _ = child.wait();
    // Clean up extracted installer staging directory after installer exits
    let _ = std::fs::remove_dir_all(&staged_dir);

    let manifest = if let (Some(root), Some(before)) = (game_root, before_snap) {
        let after = snapshot_game_files(root);
        let (added_files, modified_files) = diff_game_snapshots(&before, &after);
        if !added_files.is_empty() || !modified_files.is_empty() {
            Some(ArabicPatchManifest {
                patch_key: entry.id.clone(),
                game_name: entry.name.clone(),
                game_root: root.to_string_lossy().to_string(),
                install_dir: root.to_string_lossy().to_string(),
                version: entry.version.clone(),
                translator: entry.translator.clone(),
                installed_files: added_files,
                backups: Vec::new(),
                modified_files,
                steam_app_id: entry.steam_app_id.clone(),
            })
        } else {
            None
        }
    } else {
        None
    };

    Ok(ArabicInstallerLaunchResult {
        patch_key: entry.id.clone(),
        launched_exe: exe_path.to_string_lossy().to_string(),
        archive_sha256: actual_archive_sha,
        exe_sha256: actual_exe_sha,
        defender_status,
        install_mode: "external_exe".into(),
        done_message: None,
        manifest,
    })
}

pub fn install_arabic_patch_from_catalog(
    entry: &ArabicPatchEntry,
    game_root: &Path,
    backups_dir: &Path,
    cache_dir: &Path,
) -> Result<ArabicPatchManifest, AppError> {
    let mut prev_uninstalled = false;
    install_arabic_patch_from_catalog_with_prev(
        entry,
        game_root,
        backups_dir,
        cache_dir,
        None,
        &mut prev_uninstalled,
    )
}

pub fn download_and_verify_catalog_arabic_patch(
    entry: &ArabicPatchEntry,
    cache_dir: &Path,
    on_progress: Option<&mut dyn FnMut(DownloadProgressEvent)>,
) -> Result<(PathBuf, String), AppError> {
    if is_installer_archive_type(&entry.archive_type) {
        return Err(AppError::Validation(
            "This entry uses an external installer (.exe) and cannot be extracted directly into the game folder."
                .into(),
        ));
    }

    let ext = if !entry.archive_type.trim().is_empty() {
        entry.archive_type.trim().to_ascii_lowercase()
    } else if entry.download_url.to_ascii_lowercase().ends_with(".7z") {
        "7z".into()
    } else if entry.download_url.to_ascii_lowercase().ends_with(".pak") {
        "pak".into()
    } else {
        "zip".into()
    };

    let clean_id: String = entry
        .id
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '_' {
                c
            } else {
                '_'
            }
        })
        .collect();
    let dl_name = format!(
        "{}.{ext}",
        if clean_id.is_empty() { "patch" } else { &clean_id }
    );

    let tmp_file = cache_dir.join("arabic_dl").join(&dl_name);
    download_patch_file_with_progress(&entry.download_url, &tmp_file, &entry.name, on_progress)?;

    if let Some(ref expected) = entry.sha256 {
        let trimmed_exp = expected.trim();
        if !trimmed_exp.is_empty() {
            let actual = sha256_file(&tmp_file)?;
            if !actual.eq_ignore_ascii_case(trimmed_exp) {
                let _ = std::fs::remove_file(&tmp_file);
                return Err(AppError::Validation(format!(
                    "SHA-256 verification failed for Arabic patch archive (expected {}..., got {}...).",
                    short_hash(trimmed_exp),
                    short_hash(&actual)
                )));
            }
        }
    }

    if let Err(e) = prevalidate_arabic_patch_file(&tmp_file, &ext) {
        let _ = std::fs::remove_file(&tmp_file);
        return Err(e);
    }

    Ok((tmp_file, ext))
}

pub fn install_arabic_patch_from_catalog_with_prev(
    entry: &ArabicPatchEntry,
    game_root: &Path,
    backups_dir: &Path,
    cache_dir: &Path,
    existing_manifest: Option<&ArabicPatchManifest>,
    prev_uninstalled: &mut bool,
) -> Result<ArabicPatchManifest, AppError> {
    install_arabic_patch_from_catalog_with_progress(
        entry,
        game_root,
        backups_dir,
        cache_dir,
        existing_manifest,
        prev_uninstalled,
        None,
    )
}

pub fn install_arabic_patch_from_catalog_with_progress(
    entry: &ArabicPatchEntry,
    game_root: &Path,
    backups_dir: &Path,
    cache_dir: &Path,
    existing_manifest: Option<&ArabicPatchManifest>,
    prev_uninstalled: &mut bool,
    on_progress: Option<&mut dyn FnMut(DownloadProgressEvent)>,
) -> Result<ArabicPatchManifest, AppError> {
    let (tmp_file, ext) = download_and_verify_catalog_arabic_patch(entry, cache_dir, on_progress)?;
    let res = install_arabic_patch_from_file_with_prev(
        &entry.id,
        &entry.name,
        game_root,
        &tmp_file,
        &ext,
        &entry.install_subdir,
        &entry.version,
        &entry.translator,
        backups_dir,
        false,
        existing_manifest,
        prev_uninstalled,
    );
    let _ = std::fs::remove_file(&tmp_file);
    res
}

pub fn uninstall_arabic_patch(manifest: &ArabicPatchManifest) -> Result<(), AppError> {
    let map_perm = |e: std::io::Error, path: &str| {
        if e.kind() == std::io::ErrorKind::PermissionDenied {
            AppError::AccessDenied(path.to_string())
        } else {
            AppError::Io(e)
        }
    };
    let install_root = Path::new(&manifest.install_dir);
    let game_root = Path::new(&manifest.game_root);
    for f in &manifest.installed_files {
        let p = Path::new(f);
        if p.is_file() {
            std::fs::remove_file(p).map_err(|e| map_perm(e, f))?;
            // Clean up empty intermediate directories created by the patch (and empty ~mods)
            let mut cur_parent = p.parent();
            while let Some(par) = cur_parent {
                let is_mods = par
                    .file_name()
                    .and_then(|s| s.to_str())
                    .map(|s| s.eq_ignore_ascii_case("~mods"))
                    .unwrap_or(false);
                if par == game_root || (!is_mods && par == install_root) {
                    break;
                }
                if !par.starts_with(install_root) && !is_mods {
                    break;
                }
                if std::fs::remove_dir(par).is_err() {
                    break;
                }
                if is_mods {
                    break;
                }
                cur_parent = par.parent();
            }
        }
    }
    for bak in &manifest.backups {
        let src = Path::new(&bak.backup_path);
        if let Some(ref dst_str) = bak.target_path {
            if src.is_file() {
                let dst = Path::new(dst_str);
                if let Some(parent) = dst.parent() {
                    std::fs::create_dir_all(parent).map_err(|e| map_perm(e, dst_str))?;
                }
                // Only remove backup AFTER restore copy succeeds!
                std::fs::copy(src, dst).map_err(|e| map_perm(e, dst_str))?;
                let _ = std::fs::remove_file(src);
            }
        }
    }
    // If an external installer overwrote original game files without a local backup, ask Steam to restore them cleanly
    if !manifest.modified_files.is_empty() && manifest.backups.is_empty() {
        if let Some(ref app_id) = manifest.steam_app_id {
            let trimmed = app_id.trim();
            if !trimmed.is_empty() && trimmed.bytes().all(|b| b.is_ascii_digit()) {
                let uri = format!("steam://validate/{trimmed}");
                let _ = crate::shell_open_target(&uri);
            }
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::io::Write;
    use tempfile::tempdir;
    use zip::write::SimpleFileOptions;

    #[test]
    fn parses_arabic_catalog_with_utf8_bom() {
        let raw = "\u{FEFF}{\"schemaVersion\":1,\"updatedAt\":\"2026-12-30\",\"games\":[{\"id\":\"sh2\",\"name\":\"SILENT HILL 2\",\"steamAppId\":\"2124490\",\"translator\":\"Team AR\",\"version\":\"1.0\",\"downloadUrl\":\"https://example.com/sh2.zip\",\"installSubdir\":\"auto_ue_mods\",\"archiveType\":\"zip\"}]}";
        let cat = parse_arabic_catalog_json(raw).unwrap();
        assert_eq!(cat.games.len(), 1);
        assert_eq!(cat.games[0].id, "sh2");
        assert_eq!(cat.games[0].steam_app_id.as_deref(), Some("2124490"));
    }

    #[test]
    fn detects_ue_paks_mods_installs_backs_up_and_uninstalls_cleanly() {
        let tmp = tempdir().unwrap();
        let game_root = tmp.path().join("SilentHill2");
        let paks = game_root.join("SHProto").join("Content").join("Paks");
        std::fs::create_dir_all(&paks).unwrap();

        let mods = resolve_arabic_install_dir(&game_root, "auto_ue_mods", false).unwrap();
        assert_eq!(mods, paks.join("~mods"));

        // Plant an existing file inside ~mods to test backup & restore
        std::fs::create_dir_all(&mods).unwrap();
        std::fs::write(mods.join("arabic_p.pak"), b"OLD_MOD").unwrap();

        let zip_path = tmp.path().join("patch.zip");
        {
            let f = File::create(&zip_path).unwrap();
            let mut w = zip::ZipWriter::new(f);
            let opts = SimpleFileOptions::default();
            w.start_file("arabic_p.pak", opts).unwrap();
            w.write_all(b"NEW_ARABIC_PAK").unwrap();
            w.finish().unwrap();
        }

        let backups = tmp.path().join("backups");
        let manifest = install_arabic_patch_from_file(
            "sh2",
            "SILENT HILL 2",
            &game_root,
            &zip_path,
            "zip",
            "auto_ue_mods",
            "1.0",
            "Team AR",
            &backups,
        )
        .unwrap();
        assert_eq!(
            std::fs::read(mods.join("arabic_p.pak")).unwrap(),
            b"NEW_ARABIC_PAK"
        );

        uninstall_arabic_patch(&manifest).unwrap();
        assert_eq!(std::fs::read(mods.join("arabic_p.pak")).unwrap(), b"OLD_MOD");
    }

    #[test]
    fn blocks_arabic_patch_on_anticheat_game() {
        let tmp = tempdir().unwrap();
        let game_root = tmp.path().join("Apex Legends");
        std::fs::create_dir_all(&game_root).unwrap();
        let pak = tmp.path().join("ar.pak");
        std::fs::write(&pak, b"PAK").unwrap();

        let res = install_arabic_patch_from_file(
            "apex",
            "Apex Legends",
            &game_root,
            &pak,
            "pak",
            "",
            "1.0",
            "Team",
            &tmp.path().join("backups"),
        );
        assert!(matches!(res, Err(AppError::AntiCheatBlocked(_))));
    }

    #[test]
    fn installer_entry_requires_sha256_and_blocks_direct_extraction() {
        let tmp = tempdir().unwrap();
        let entry = ArabicPatchEntry {
            id: "sh2-installer".into(),
            name: "SILENT HILL 2".into(),
            steam_app_id: Some("2124490".into()),
            cover_url: None,
            translator: "IBRAHIM ALOBAIDI".into(),
            source_url: Some("https://ta3reebat.com/translations/silent-hill-2/".into()),
            version: "1.0.2".into(),
            notes: "".into(),
            download_url: "https://ta3reebat.net/Tarib_SilentHill2_Installer.zip".into(),
            sha256: None,
            install_subdir: "".into(),
            archive_type: "installer".into(),
            installer_exe: Some("Tarib_Installer.exe".into()),
            installer_exe_sha256: None,
        };

        // Must never extract an installer directly into a game folder
        let direct = install_arabic_patch_from_catalog(
            &entry,
            tmp.path(),
            &tmp.path().join("backups"),
            &tmp.path().join("cache"),
        );
        assert!(matches!(direct, Err(AppError::Validation(_))));

        // Must refuse to download/run without a valid 64-char SHA-256 hash
        let run_res = run_arabic_installer_from_catalog(
            &entry,
            None,
            &tmp.path().join("backups"),
            &tmp.path().join("cache"),
        );
        assert!(matches!(run_res, Err(AppError::Validation(_))));
    }

    #[test]
    fn resolves_staged_installer_exe_safely_and_scans_clean_temp_dir() {
        let tmp = tempdir().unwrap();
        let staged = tmp.path().join("staged");
        std::fs::create_dir_all(&staged).unwrap();
        std::fs::write(staged.join("Tarib_Installer.exe"), b"NOT_A_REAL_EXE_TEST").unwrap();

        let found = resolve_staged_installer_exe(&staged, Some("Tarib_Installer.exe")).unwrap();
        assert_eq!(found, staged.join("Tarib_Installer.exe"));

        // Reject traversal or non-exe targets
        assert!(resolve_staged_installer_exe(&staged, Some("../evil.exe")).is_err());
        assert!(resolve_staged_installer_exe(&staged, Some("script.bat")).is_err());

        // Real Windows Defender scan on clean staged folder
        if find_defender_cli().is_some() {
            assert_eq!(scan_path_with_defender(&staged).unwrap(), "clean");
        }
    }

    #[test]
    fn extract_zip_to_staging_strips_long_single_root_folder_to_avoid_max_path() {
        use std::io::Write;
        let tmp = tempdir().unwrap();
        let zip_path = tmp.path().join("long_asmar.zip");
        let wrapper = "Ni.no.Kuni.Wrath.of.the.White.Witch.Remastered.-.Asmar.Arabic.Launcher.v2026.11.22.1";
        let exe_name = format!("{wrapper}.exe");
        let rel_in_zip = format!("{wrapper}/{exe_name}");

        {
            let file = File::create(&zip_path).unwrap();
            let mut zw = zip::ZipWriter::new(file);
            let opts = zip::write::SimpleFileOptions::default();
            zw.start_file(&rel_in_zip, opts).unwrap();
            zw.write_all(b"FAKE_ASMAR_LAUNCHER_EXE").unwrap();
            zw.start_file(format!("{wrapper}/data.bin"), opts).unwrap();
            zw.write_all(b"DATA").unwrap();
            zw.finish().unwrap();
        }

        let short_key = short_installer_dir_key("ni-no-kuni-wrath-of-the-white-witch-remastered");
        assert_eq!(short_key.len(), 8);
        let staged = tmp.path().join("ai").join(&short_key).join("s");
        let stripped = extract_zip_to_staging(&zip_path, &staged).unwrap();
        assert_eq!(stripped.as_deref(), Some(wrapper));

        let eff = strip_staged_prefix(Some(&rel_in_zip), stripped.as_deref());
        assert_eq!(eff.as_deref(), Some(exe_name.as_str()));

        let resolved = resolve_staged_installer_exe(&staged, eff.as_deref()).unwrap();
        assert_eq!(resolved, staged.join(&exe_name));
        assert!(staged.join("data.bin").is_file());
    }

    #[test]
    fn snapshot_diff_tracks_added_and_modified_files_and_uninstall_removes_added() {
        let tmp = tempdir().unwrap();
        let game_root = tmp.path().join("SILENT HILL 2");
        let paks = game_root.join("SHProto").join("Content").join("Paks");
        std::fs::create_dir_all(&paks).unwrap();
        let orig = paks.join("SHProto-Windows.pak");
        std::fs::write(&orig, b"ORIGINAL_GAME_PAK").unwrap();

        let before = snapshot_game_files(&game_root);

        // Simulate external installer adding a mod pak inside ~mods
        let mods = paks.join("~mods");
        std::fs::create_dir_all(&mods).unwrap();
        let added_pak = mods.join("Tarib_SH2_Arabic_P.pak");
        std::fs::write(&added_pak, b"ARABIC_PAK").unwrap();

        let after = snapshot_game_files(&game_root);
        let (added, modified) = diff_game_snapshots(&before, &after);
        assert_eq!(added.len(), 1);
        assert_eq!(PathBuf::from(&added[0]), added_pak);
        assert!(modified.is_empty());

        let manifest = ArabicPatchManifest {
            patch_key: "silent-hill-2".into(),
            game_name: "SILENT HILL 2".into(),
            game_root: game_root.to_string_lossy().to_string(),
            install_dir: game_root.to_string_lossy().to_string(),
            version: "1.0.2".into(),
            translator: "IBRAHIM ALOBAIDI".into(),
            installed_files: added,
            backups: Vec::new(),
            modified_files: modified,
            steam_app_id: Some("2124490".into()),
        };
        uninstall_arabic_patch(&manifest).unwrap();
        assert!(!added_pak.exists());
        assert!(!mods.exists());
        assert!(orig.exists());
    }

    fn build_synthetic_tarib(config_ini: &str, payload_files: &[(&str, &[u8])]) -> Vec<u8> {
        let mut payload_buf = std::io::Cursor::new(Vec::new());
        {
            let mut w = zip::ZipWriter::new(&mut payload_buf);
            let opts = SimpleFileOptions::default();
            for (name, data) in payload_files {
                w.start_file(*name, opts).unwrap();
                w.write_all(data).unwrap();
            }
            w.finish().unwrap();
        }
        let payload_bytes = payload_buf.into_inner();
        let cfg_bytes = config_ini.as_bytes();

        let entries: Vec<(&str, &[u8])> = vec![
            ("config.ini", cfg_bytes),
            ("payload.zip", &payload_bytes),
        ];
        // Header: 8 (magic) + 4 (ver) + 4 (count) + per entry (4 + name_len + 8 + 8)
        let mut header_len: usize = 16;
        for (name, _) in &entries {
            header_len += 4 + name.len() + 16;
        }
        let mut out = Vec::new();
        out.extend_from_slice(b"TARIBDAT");
        out.extend_from_slice(&1u32.to_le_bytes());
        out.extend_from_slice(&(entries.len() as u32).to_le_bytes());
        let mut cur_ofs = header_len as u64;
        for (name, data) in &entries {
            out.extend_from_slice(&(name.len() as u32).to_le_bytes());
            out.extend_from_slice(name.as_bytes());
            out.extend_from_slice(&cur_ofs.to_le_bytes());
            out.extend_from_slice(&(data.len() as u64).to_le_bytes());
            cur_ofs += data.len() as u64;
        }
        for (_, data) in &entries {
            out.extend_from_slice(data);
        }
        out
    }

    #[test]
    fn installs_tarib_natively_without_extracting_exe_backs_up_and_uninstalls() {
        let tmp = tempdir().unwrap();
        let game_root = tmp.path().join("SplitFiction");
        let paks_dir = game_root.join("Split").join("Content").join("Paks");
        std::fs::create_dir_all(&paks_dir).unwrap();
        // Existing file to verify automatic backup & restore
        std::fs::create_dir_all(paks_dir.join("~mods")).unwrap();
        std::fs::write(paks_dir.join("~mods").join("existing.pak"), b"OLD_FILE").unwrap();

        let tarib_bytes = build_synthetic_tarib(
            "Brand = تعريبات\nInstallSubdir = Split\\Content\\Paks\nDoneMessage = تم التثبيت!\\nاترك اللغة على English\n",
            &[
                ("~mods/Tarib_Arabic_P.pak", b"ARABIC_PAK_DATA"),
                ("~mods/existing.pak", b"NEW_OVERWRITE_DATA"),
            ],
        );

        let outer_zip = tmp.path().join("Tarib_SplitFiction_Installer.zip");
        {
            let f = File::create(&outer_zip).unwrap();
            let mut w = zip::ZipWriter::new(f);
            let opts = SimpleFileOptions::default();
            w.start_file("Tarib_Installer.exe", opts).unwrap();
            w.write_all(b"MZ_FAKE_UNSIGNED_EXE_NEVER_EXTRACTED").unwrap();
            w.start_file("Tarib_SplitFiction_Installer.tarib", opts)
                .unwrap();
            w.write_all(&tarib_bytes).unwrap();
            w.finish().unwrap();
        }

        let entry = ArabicPatchEntry {
            id: "split-fiction".into(),
            name: "Split Fiction".into(),
            steam_app_id: Some("2001120".into()),
            cover_url: None,
            translator: "IBRAHIM ALOBAIDI".into(),
            source_url: Some("https://ta3reebat.com/translations/split-fiction/".into()),
            version: "1.0".into(),
            notes: "".into(),
            download_url: "https://ta3reebat.net/Tarib_SplitFiction_Installer.zip".into(),
            sha256: Some("0".repeat(64)),
            install_subdir: "".into(),
            archive_type: "installer".into(),
            installer_exe: Some("Tarib_Installer.exe".into()),
            installer_exe_sha256: None,
        };

        let work_dir = tmp.path().join("work");
        let backups_dir = tmp.path().join("backups");
        std::fs::create_dir_all(&work_dir).unwrap();

        let res = try_install_tarib_from_verified_zip(
            &outer_zip,
            &entry,
            &game_root,
            &backups_dir,
            &work_dir,
            &"a".repeat(64),
        )
        .unwrap()
        .expect("should install natively from TARIBDAT");

        assert_eq!(res.install_mode, "native_tarib");
        assert_eq!(res.defender_status, "not_needed_native");
        assert!(res.launched_exe.is_empty());
        assert_eq!(
            res.done_message.as_deref(),
            Some("تم التثبيت!\nاترك اللغة على English")
        );
        // Verify Tarib_Installer.exe was NEVER extracted anywhere in work_dir or game_root
        assert!(!work_dir.join("Tarib_Installer.exe").exists());
        assert!(!game_root.join("Tarib_Installer.exe").exists());
        // Verify files installed cleanly
        assert_eq!(
            std::fs::read(paks_dir.join("~mods").join("Tarib_Arabic_P.pak")).unwrap(),
            b"ARABIC_PAK_DATA"
        );
        assert_eq!(
            std::fs::read(paks_dir.join("~mods").join("existing.pak")).unwrap(),
            b"NEW_OVERWRITE_DATA"
        );

        // Verify clean uninstall removes added files and restores original backed-up file
        let manifest = res.manifest.unwrap();
        uninstall_arabic_patch(&manifest).unwrap();
        assert!(!paks_dir.join("~mods").join("Tarib_Arabic_P.pak").exists());
        assert_eq!(
            std::fs::read(paks_dir.join("~mods").join("existing.pak")).unwrap(),
            b"OLD_FILE"
        );
    }

    #[test]
    fn tarib_with_ue3_binary_patcher_or_ini_edits_falls_back_safely() {
        let tmp = tempdir().unwrap();

        // Case 1: tarib_ue3 binary patch payload -> must NOT install natively
        let tarib_ue3 = build_synthetic_tarib(
            "InstallSubdir = \n",
            &[("tarib_ue3/pkg/BmGame/CookedPC/BmGame.u.bin", b"PATCH")],
        );
        let ue3_path = tmp.path().join("ue3.tarib");
        let pay_out = tmp.path().join("pay_ue3.zip");
        std::fs::write(&ue3_path, &tarib_ue3).unwrap();
        let (_, zip_path) = parse_tarib_container(&ue3_path, &pay_out).unwrap().unwrap();
        assert!(!is_payload_zip_native_eligible(&zip_path).unwrap());

        // Case 2: non-empty IniEdits -> parse_tarib_container returns None (fallback)
        let tarib_ini = build_synthetic_tarib(
            "InstallSubdir = \nIniEdits = Engine.ini:Section:Key=Val\n",
            &[("arabic.pak", b"DATA")],
        );
        let ini_path = tmp.path().join("ini.tarib");
        let pay_ini = tmp.path().join("pay_ini.zip");
        std::fs::write(&ini_path, &tarib_ini).unwrap();
        assert!(parse_tarib_container(&ini_path, &pay_ini).unwrap().is_none());

        // Case 3: corrupted/out-of-bounds TARIBDAT header -> returns Ok(None) or Err safely (no panic)
        let bad_path = tmp.path().join("corrupt.tarib");
        let mut oob = Vec::new();
        oob.extend_from_slice(b"TARIBDAT");
        oob.extend_from_slice(&1u32.to_le_bytes());
        oob.extend_from_slice(&1u32.to_le_bytes());
        oob.extend_from_slice(&10u32.to_le_bytes());
        oob.extend_from_slice(b"config.ini");
        oob.extend_from_slice(&999_999u64.to_le_bytes());
        oob.extend_from_slice(&128u64.to_le_bytes());
        std::fs::write(&bad_path, &oob).unwrap();
        assert!(parse_tarib_container(&bad_path, &pay_ini).unwrap().is_none());

        // Case 4: executable/script inside payload.zip -> must NOT install natively
        let tarib_exe = build_synthetic_tarib(
            "InstallSubdir = \n",
            &[("helper.bat", b"@echo off"), ("arabic.pak", b"DATA")],
        );
        let exe_tarib_path = tmp.path().join("with_bat.tarib");
        let pay_bat = tmp.path().join("pay_bat.zip");
        std::fs::write(&exe_tarib_path, &tarib_exe).unwrap();
        let (_, bat_zip) = parse_tarib_container(&exe_tarib_path, &pay_bat)
            .unwrap()
            .unwrap();
        assert!(!is_payload_zip_native_eligible(&bat_zip).unwrap());

        // Case 5: .tarib_patch, nested .tarib, .tarib_append, .tpatch, .asrpatch, _tarib_me3/,
        // and core.psarc/ payloads -> must ALL fall back to external installer
        for sample_path in [
            "oriwotw_Data/resources.assets.tarib_patch",
            "metro/patch.tarib",
            "base/strings.tarib_append",
            "tlou2/loc.tpatch",
            "se5/text.asrpatch",
            "witcher/dialog.taribwt",
            "dxhr/text.tarib_dxhr",
            "fo76/strings.tarib_ba2",
            "re4/old.tarib_delete",
            "_tarib_me3/config.toml",
            "core.psarc/fonts/DINPro-Medium.otf",
        ] {
            let tarib_bytes = build_synthetic_tarib("InstallSubdir = \n", &[(sample_path, b"PATCH")]);
            let t_path = tmp.path().join("special.tarib");
            let p_path = tmp.path().join("special_pay.zip");
            std::fs::write(&t_path, &tarib_bytes).unwrap();
            let (_, pay_zip) = parse_tarib_container(&t_path, &p_path).unwrap().unwrap();
            assert!(
                !is_payload_zip_native_eligible(&pay_zip).unwrap(),
                "expected fallback for {sample_path}"
            );
        }

        // Case 6: strict allowlist rejects unknown/hook config.ini keys and env-var InstallSubdir
        for cfg_line in [
            "UeMerge = Game\\Content\\Paks|en",
            "KeepExisting = winhttp.dll",
            "RequireSizes = common.arc=1234",
            "ListFileAdd = Mods\\mod_order.txt|tarib_arabic",
            "UnityPrefsKey = HKCU\\Software\\Test",
            "InstallSubdir = %USERPROFILE%\\AppData\\LocalLow\\Game\\Mods",
        ] {
            let cfg = parse_tarib_config(cfg_line);
            assert!(
                cfg.has_unsupported_hooks,
                "expected hook detection for: {cfg_line}"
            );
        }
    }

    #[test]
    fn installer_zip_allows_updated_tarib_when_inner_exe_sha256_matches_and_blocks_tampered_exe() {
        let tmp = tempdir().unwrap();
        let exe_bytes = b"MZ_VERIFIED_TARIB_INSTALLER_BINARY_V1";
        let expected_exe_sha = hex::encode_upper(Sha256::digest(exe_bytes));

        // Build v1 installer ZIP and record its outer SHA-256
        let zip_v1 = tmp.path().join("Tarib_Ori_v1.zip");
        {
            let f = File::create(&zip_v1).unwrap();
            let mut w = zip::ZipWriter::new(f);
            let opts = SimpleFileOptions::default();
            w.start_file("Tarib_Installer.exe", opts).unwrap();
            w.write_all(exe_bytes).unwrap();
            w.start_file("Ori.tarib", opts).unwrap();
            w.write_all(b"TARIB_V1_TRANSLATION").unwrap();
            w.finish().unwrap();
        }
        let v1_outer_sha = sha256_file(&zip_v1).unwrap();

        // Build v2 installer ZIP: updated .tarib payload, SAME Tarib_Installer.exe
        let zip_v2 = tmp.path().join("Tarib_Ori_v2.zip");
        {
            let f = File::create(&zip_v2).unwrap();
            let mut w = zip::ZipWriter::new(f);
            let opts = SimpleFileOptions::default();
            w.start_file("Tarib_Installer.exe", opts).unwrap();
            w.write_all(exe_bytes).unwrap();
            w.start_file("Ori.tarib", opts).unwrap();
            w.write_all(b"TARIB_V2_UPDATED_TRANSLATION_CONTENT").unwrap();
            w.finish().unwrap();
        }
        let v2_outer_sha = sha256_file(&zip_v2).unwrap();
        assert_ne!(v1_outer_sha, v2_outer_sha);

        // Must PASS when installerExeSha256 matches even though outer ZIP hash drifted
        let verified_sha = verify_installer_download(
            &zip_v2,
            "tarib_ori_v2.zip",
            Some(&v1_outer_sha),
            Some(&expected_exe_sha),
            Some("Tarib_Installer.exe"),
        )
        .unwrap();
        assert_eq!(verified_sha, v2_outer_sha);

        // Must FAIL when installerExeSha256 is NOT pinned and outer ZIP hash drifted
        let strict_outer = verify_installer_download(
            &zip_v2,
            "tarib_ori_v2.zip",
            Some(&v1_outer_sha),
            None,
            Some("Tarib_Installer.exe"),
        );
        assert!(matches!(strict_outer, Err(AppError::Validation(_))));

        // Build tampered ZIP where Tarib_Installer.exe was modified -> MUST FAIL
        let zip_tampered = tmp.path().join("Tarib_Ori_tampered.zip");
        {
            let f = File::create(&zip_tampered).unwrap();
            let mut w = zip::ZipWriter::new(f);
            let opts = SimpleFileOptions::default();
            w.start_file("Tarib_Installer.exe", opts).unwrap();
            w.write_all(b"MZ_MODIFIED_EVIL_INSTALLER").unwrap();
            w.start_file("Ori.tarib", opts).unwrap();
            w.write_all(b"TARIB_V2_UPDATED_TRANSLATION_CONTENT").unwrap();
            w.finish().unwrap();
        }
        let tampered_res = verify_installer_download(
            &zip_tampered,
            "tarib_ori_tampered.zip",
            Some(&v1_outer_sha),
            Some(&expected_exe_sha),
            Some("Tarib_Installer.exe"),
        );
        assert!(matches!(tampered_res, Err(AppError::Validation(_))));
    }

    #[test]
    fn tarib_native_validates_checkfiles_and_falls_back_on_wrong_folder() {
        let tmp = tempdir().unwrap();
        let wrong_dir = tmp.path().join("WrongFolder");
        let right_dir = tmp.path().join("RightGame");
        std::fs::create_dir_all(&wrong_dir).unwrap();
        std::fs::create_dir_all(right_dir.join("game")).unwrap();
        std::fs::write(right_dir.join("game").join("HaloInfinite.exe"), b"EXE").unwrap();

        let tarib_bytes = build_synthetic_tarib(
            "Brand = تعريبات\nCheckFiles = game\\HaloInfinite.exe\nInstallSubdir = \n",
            &[("arabic.pak", b"ARABIC_DATA")],
        );
        let outer_zip = tmp.path().join("Tarib_Halo_Installer.zip");
        {
            let f = File::create(&outer_zip).unwrap();
            let mut w = zip::ZipWriter::new(f);
            let opts = SimpleFileOptions::default();
            w.start_file("Tarib_Installer.exe", opts).unwrap();
            w.write_all(b"MZ_FAKE").unwrap();
            w.start_file("Tarib_Halo_Installer.tarib", opts).unwrap();
            w.write_all(&tarib_bytes).unwrap();
            w.finish().unwrap();
        }
        let entry = ArabicPatchEntry {
            id: "halo-infinite".into(),
            name: "Halo Infinite".into(),
            steam_app_id: Some("1240440".into()),
            cover_url: None,
            translator: "IBRAHIM ALOBAIDI".into(),
            source_url: None,
            version: "1.0".into(),
            notes: "".into(),
            download_url: "https://ta3reebat.net/Tarib_Halo_Installer.zip".into(),
            sha256: Some("0".repeat(64)),
            install_subdir: "".into(),
            archive_type: "installer".into(),
            installer_exe: Some("Tarib_Installer.exe".into()),
            installer_exe_sha256: None,
        };

        let work_dir = tmp.path().join("work");
        let backups_dir = tmp.path().join("backups");
        std::fs::create_dir_all(&work_dir).unwrap();

        // Wrong folder (missing CheckFiles) -> returns Ok(None) and writes nothing
        let wrong_res = try_install_tarib_from_verified_zip(
            &outer_zip,
            &entry,
            &wrong_dir,
            &backups_dir,
            &work_dir,
            &"b".repeat(64),
        )
        .unwrap();
        assert!(wrong_res.is_none());
        assert!(!wrong_dir.join("arabic.pak").exists());

        // Right folder (CheckFiles present) -> installs natively
        let right_res = try_install_tarib_from_verified_zip(
            &outer_zip,
            &entry,
            &right_dir,
            &backups_dir,
            &work_dir,
            &"b".repeat(64),
        )
        .unwrap()
        .expect("should install natively when CheckFiles matches");
        assert_eq!(right_res.install_mode, "native_tarib");
        assert_eq!(std::fs::read(right_dir.join("arabic.pak")).unwrap(), b"ARABIC_DATA");
    }

    #[test]
    fn failed_reinstall_preserves_previous_manifest_files_and_catalog_allows_campaign_ac() {
        let tmp = tempdir().unwrap();
        let game_root = tmp.path().join("Halo Infinite");
        let eac_dir = game_root.join("EasyAntiCheat");
        std::fs::create_dir_all(&eac_dir).unwrap();
        std::fs::write(eac_dir.join("EasyAntiCheat_EOS_Setup.exe"), b"stub").unwrap();
        let prev_file = game_root.join("existing_arabic.pak");
        std::fs::write(&prev_file, b"PREV_PATCH").unwrap();

        let prev_manifest = ArabicPatchManifest {
            patch_key: "halo-infinite".into(),
            game_name: "Halo Infinite".into(),
            game_root: game_root.to_string_lossy().to_string(),
            install_dir: game_root.to_string_lossy().to_string(),
            version: "1.0".into(),
            translator: "IBRAHIM ALOBAIDI".into(),
            installed_files: vec![prev_file.to_string_lossy().to_string()],
            backups: Vec::new(),
            modified_files: Vec::new(),
            steam_app_id: Some("1240440".into()),
        };

        // Entry without SHA-256 must fail with Validation (NOT AntiCheatBlocked!)
        // and must NOT uninstall prev_manifest before failing.
        let entry = ArabicPatchEntry {
            id: "halo-infinite".into(),
            name: "Halo Infinite".into(),
            steam_app_id: Some("1240440".into()),
            cover_url: None,
            translator: "IBRAHIM ALOBAIDI".into(),
            source_url: None,
            version: "1.1".into(),
            notes: "".into(),
            download_url: "https://ta3reebat.net/Tarib_Halo_Installer.zip".into(),
            sha256: None,
            install_subdir: "".into(),
            archive_type: "installer".into(),
            installer_exe: Some("Tarib_Installer.exe".into()),
            installer_exe_sha256: None,
        };

        let mut prev_uninstalled = false;
        let err = run_arabic_installer_from_catalog_with_prev(
            &entry,
            Some(&game_root),
            &tmp.path().join("backups"),
            &tmp.path().join("cache"),
            Some(&prev_manifest),
            &mut prev_uninstalled,
        )
        .unwrap_err();

        // Must reach SHA-256 validation instead of being blocked by AntiCheatBlocked
        assert!(matches!(err, AppError::Validation(_)));
        assert!(!prev_uninstalled);
        assert!(prev_file.exists(), "previous patch must stay intact when reinstall fails early");
    }

    #[test]
    fn blocks_hidden_executables_and_scripts_in_local_arabic_archives_and_cleans_previous_local_patch() {
        let tmp = tempdir().unwrap();
        let game_root = tmp.path().join("SilentHill2");
        std::fs::create_dir_all(&game_root).unwrap();
        let backups_dir = tmp.path().join("backups");

        // Original game file that patch v1 overwrites
        let orig_loc = game_root.join("data_en.loc");
        std::fs::write(&orig_loc, b"ORIGINAL_ENGLISH").unwrap();

        // 1. Patch v1 installs data_en.loc + extra_v1.font
        let zip1 = tmp.path().join("patch_v1.zip");
        {
            let f = File::create(&zip1).unwrap();
            let mut w = zip::ZipWriter::new(f);
            w.start_file("data_en.loc", SimpleFileOptions::default()).unwrap();
            w.write_all(b"ARABIC_V1").unwrap();
            w.start_file("extra_v1.font", SimpleFileOptions::default()).unwrap();
            w.write_all(b"FONT_V1").unwrap();
            w.finish().unwrap();
        }
        let mut prev_uninstalled = false;
        let m1 = install_arabic_patch_from_file_with_prev(
            "local-sh2",
            "Silent Hill 2",
            &game_root,
            &zip1,
            "",
            "",
            "Local",
            "Local file",
            &backups_dir,
            true,
            None,
            &mut prev_uninstalled,
        )
        .unwrap();
        assert_eq!(std::fs::read(&orig_loc).unwrap(), b"ARABIC_V1");
        assert!(game_root.join("extra_v1.font").is_file());

        // 2. Malicious archive containing hidden .exe / .ps1 must be rejected BEFORE uninstalling m1!
        for bad_entry in ["payload.exe", "scripts/run.ps1", "dropper.bat", "hook.cmd"] {
            let bad_zip = tmp.path().join("evil_patch.zip");
            {
                let f = File::create(&bad_zip).unwrap();
                let mut w = zip::ZipWriter::new(f);
                w.start_file("safe.pak", SimpleFileOptions::default()).unwrap();
                w.write_all(b"SAFE").unwrap();
                w.start_file(bad_entry, SimpleFileOptions::default()).unwrap();
                w.write_all(b"MZ_EVIL").unwrap();
                w.finish().unwrap();
            }
            let mut uninstalled_on_bad = false;
            let err = install_arabic_patch_from_file_with_prev(
                "local-sh2",
                "Silent Hill 2",
                &game_root,
                &bad_zip,
                "",
                "",
                "Local",
                "Local file",
                &backups_dir,
                true,
                Some(&m1),
                &mut uninstalled_on_bad,
            )
            .unwrap_err();
            assert!(matches!(err, AppError::Validation(_)));
            assert!(!uninstalled_on_bad, "m1 must NOT be uninstalled when new archive is rejected");
            assert!(!game_root.join("safe.pak").exists());
            assert!(!game_root.join(bad_entry).exists());
            assert!(game_root.join("extra_v1.font").is_file());
        }

        // 3. Patch v2 replaces m1 cleanly: removes extra_v1.font, installs data_en.loc (v2) + extra_v2.font,
        //    and uninstalling m2 restores ORIGINAL_ENGLISH!
        let zip2 = tmp.path().join("patch_v2.zip");
        {
            let f = File::create(&zip2).unwrap();
            let mut w = zip::ZipWriter::new(f);
            w.start_file("data_en.loc", SimpleFileOptions::default()).unwrap();
            w.write_all(b"ARABIC_V2").unwrap();
            w.start_file("extra_v2.font", SimpleFileOptions::default()).unwrap();
            w.write_all(b"FONT_V2").unwrap();
            w.finish().unwrap();
        }
        let mut uninstalled_v1 = false;
        let m2 = install_arabic_patch_from_file_with_prev(
            "local-sh2",
            "Silent Hill 2",
            &game_root,
            &zip2,
            "",
            "",
            "Local",
            "Local file",
            &backups_dir,
            true,
            Some(&m1),
            &mut uninstalled_v1,
        )
        .unwrap();
        assert!(uninstalled_v1);
        assert!(!game_root.join("extra_v1.font").exists(), "orphaned file from v1 must be cleaned");
        assert!(game_root.join("extra_v2.font").is_file());
        assert_eq!(std::fs::read(&orig_loc).unwrap(), b"ARABIC_V2");

        // Uninstalling m2 restores ORIGINAL_ENGLISH
        uninstall_arabic_patch(&m2).unwrap();
        assert_eq!(std::fs::read(&orig_loc).unwrap(), b"ORIGINAL_ENGLISH");
        assert!(!game_root.join("extra_v2.font").exists());
    }
}
