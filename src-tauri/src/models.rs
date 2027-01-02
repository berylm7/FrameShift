use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, HashMap};
use thiserror::Error;

#[derive(Debug, Error)]
pub enum AppError {
    #[error("IO error: {0}")]
    Io(#[from] std::io::Error),
    #[error("JSON error: {0}")]
    Json(#[from] serde_json::Error),
    #[error("ZIP error: {0}")]
    Zip(#[from] zip::result::ZipError),
    #[error("Validation error: {0}")]
    Validation(String),
    #[error("Access denied: {0}")]
    AccessDenied(String),
    #[error("Installation blocked — Anti-Cheat detected: {0}")]
    AntiCheatBlocked(String),
    #[error("Game is currently running: {0}")]
    GameRunning(String),
    #[error("Not found: {0}")]
    NotFound(String),
}

impl Serialize for AppError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        serializer.serialize_str(&self.to_string())
    }
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum GpuTier {
    Rtx30Sm86,
    Rtx20Sm75,
    Rtx40Ada,
    Rtx50Blackwell,
    Unsupported,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum HagsStatus {
    Enabled,
    Disabled,
    Unknown,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum GpuFamily {
    NvidiaRtx,
    NvidiaGtx16,
    NvidiaGtx,
    AmdRdna4,
    AmdRdna3,
    AmdRdna2,
    AmdRdna1,
    AmdOther,
    IntelArc,
    Unknown,
}

impl Default for GpuFamily {
    fn default() -> Self {
        GpuFamily::Unknown
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SystemReadiness {
    pub gpu_name: String,
    pub gpu_tier: GpuTier,
    #[serde(default)]
    pub gpu_family: GpuFamily,
    pub driver_version: Option<f32>,
    pub driver_version_raw: Option<String>,
    pub driver_meets_floor: bool,
    pub hags: HagsStatus,
}

#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PackageCapabilities {
    pub has_xefg: bool,
    pub has_sr: bool,
    pub has_rr: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PackageInfo {
    pub id: String,
    pub label: String,
    pub version: String,
    pub root_dir: String,
    pub source_zip: Option<String>,
    pub imported_at: String,
    pub capabilities: PackageCapabilities,
    pub available_proxies: Vec<String>,
    pub proxy_hashes: HashMap<String, String>,
    pub backend_hash: String,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum GameSource {
    Steam,
    Epic,
    Gog,
    Xbox,
    CustomFolder,
    Manual,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum GraphicsApi {
    D3d12,
    VulkanOnly,
    Unknown,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum DlssgGeneration {
    GenB,
    GenA,
    NotFound,
    Unknown,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum ProxyRole {
    Available,
    InstalledCurrent,
    LegacyDlssgProxy,
    ForeignConflict { label: Option<String> },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProxyCandidate {
    pub name: String,
    pub imported: bool,
    pub render_path: bool,
    pub excluded_for_vulkan: bool,
    pub available_in_package: bool,
    pub role: ProxyRole,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ProxyRecommendation {
    pub proxy_name: String,
    pub reason_code: String,
    pub skipped_conflicts: Vec<String>,
    pub candidates: Vec<ProxyCandidate>,
}

#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum AntiCheatTier {
    #[default]
    None,
    HybridWarning,
    OnlineBlocked,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AntiCheatStatus {
    pub detected: bool,
    pub names: Vec<String>,
    #[serde(default)]
    pub tier: AntiCheatTier,
}

impl AntiCheatStatus {
    pub fn is_hard_blocked(&self) -> bool {
        self.detected && self.tier == AntiCheatTier::OnlineBlocked
    }

    pub fn is_hybrid_warning(&self) -> bool {
        self.detected && self.tier == AntiCheatTier::HybridWarning
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct IniConfig {
    pub enabled: bool,
    pub engine: String,
    pub max_generated_frames: u8,
    pub dlssg_optimized: u8,
    pub dlssg_mode: String,
    pub dlssg_preset: String,
    pub xefg_mode: String,
    pub xefg_flow_resolution: String,
    pub xefg_use_hudless: String,
    pub sr_mode: String,
    pub rr_mode: String,
    pub runtime_mode: String,
    pub logging_level: u8,
    pub logging_directory: String,
    pub debug_hud: bool,
    pub toggle_official_key: Option<String>,
    pub marker_scale: u8,
    pub frame_timing: bool,
    pub spoof_arch_to_game: String,
    pub spoof_arch_value: String,
    #[serde(default)]
    pub extra_keys: BTreeMap<String, BTreeMap<String, String>>,
}

impl Default for IniConfig {
    fn default() -> Self {
        Self {
            enabled: true,
            engine: "DLSS".into(),
            max_generated_frames: 1,
            dlssg_optimized: 1,
            dlssg_mode: "Quality".into(),
            dlssg_preset: "C".into(),
            xefg_mode: "Quality".into(),
            xefg_flow_resolution: "Middle".into(),
            xefg_use_hudless: "Auto".into(),
            sr_mode: "Off".into(),
            rr_mode: "Off".into(),
            runtime_mode: "Bundled".into(),
            logging_level: 1,
            logging_directory: r"dlssg_sm86\logs".into(),
            debug_hud: false,
            toggle_official_key: None,
            marker_scale: 3,
            frame_timing: false,
            spoof_arch_to_game: "Auto".into(),
            spoof_arch_value: "Auto".into(),
            extra_keys: BTreeMap::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameAnalysis {
    pub exe_path: String,
    pub exe_dir: String,
    pub graphics_api: GraphicsApi,
    pub dlssg_generation: DlssgGeneration,
    pub dlssg_version: Option<String>,
    pub dlssg_path: Option<String>,
    pub has_dlss_sr: bool,
    pub has_streamline: bool,
    pub anticheat: AntiCheatStatus,
    pub foreign_mods: Vec<String>,
    pub installed: bool,
    pub installed_external: bool,
    pub installed_proxy: Option<String>,
    pub installed_package_id: Option<String>,
    pub needs_upgrade: bool,
    pub legacy_proxies: Vec<String>,
    pub recommendation: ProxyRecommendation,
    pub current_ini: Option<IniConfig>,
    pub ini_migration_notices: Vec<String>,
    #[serde(default)]
    pub has_swapped_dlls: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameEntry {
    pub id: String,
    pub name: String,
    pub source: GameSource,
    pub root_dir: String,
    pub exe_path: String,
    pub candidate_exes: Vec<String>,
    #[serde(default)]
    pub steam_app_id: Option<String>,
    #[serde(default)]
    pub anticheat: AntiCheatStatus,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct BackupRecord {
    pub filename: String,
    pub backup_path: String,
    #[serde(default)]
    pub target_path: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallManifest {
    pub game_id: String,
    pub package_id: String,
    pub exe_dir: String,
    pub proxy_name: String,
    pub installed_at: String,
    pub backups: Vec<BackupRecord>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum LogVerdict {
    Working,
    ProxyNotLoaded,
    BlockedByEnvironment,
    BlockedByGameGenA,
    ConfigError,
    BackendError,
    CrashDetected,
    NoLogYet,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LogIssue {
    pub code: String,
    pub severity: String,
    pub detail: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LogDiagnostics {
    pub log_path: String,
    pub exists: bool,
    pub verdict: LogVerdict,
    pub exe_name: String,
    pub session_pid: Option<u32>,
    pub active_proxy: Option<String>,
    pub standby_proxies: Vec<String>,
    pub runtime_redirected: bool,
    pub backend_ok: bool,
    pub install_active: bool,
    pub clean_exit: bool,
    pub evaluates: Option<u64>,
    pub issues: Vec<LogIssue>,
    pub recent_lines: Vec<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Hash, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum SwappableDllKind {
    Dlss,
    DlssG,
    DlssD,
    Xess,
    Fsr31Dx12,
}

impl SwappableDllKind {
    pub fn filename(&self) -> &'static str {
        match self {
            SwappableDllKind::Dlss => "nvngx_dlss.dll",
            SwappableDllKind::DlssG => "nvngx_dlssg.dll",
            SwappableDllKind::DlssD => "nvngx_dlssd.dll",
            SwappableDllKind::Xess => "libxess.dll",
            SwappableDllKind::Fsr31Dx12 => "amd_fidelityfx_dx12.dll",
        }
    }

    pub fn cache_key(&self) -> &'static str {
        match self {
            SwappableDllKind::Dlss => "dlss",
            SwappableDllKind::DlssG => "dlss_g",
            SwappableDllKind::DlssD => "dlss_d",
            SwappableDllKind::Xess => "xess",
            SwappableDllKind::Fsr31Dx12 => "fsr_31_dx12",
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameSwappableDll {
    pub kind: SwappableDllKind,
    pub filename: String,
    pub path: String,
    pub current_version: Option<String>,
    pub md5_hash: String,
    pub has_backup: bool,
    pub original_version: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ManifestDllRecord {
    pub kind: SwappableDllKind,
    pub version: String,
    pub version_number: u64,
    pub md5_hash: String,
    pub zip_md5_hash: String,
    pub download_url: String,
    pub file_size: u64,
    pub zip_file_size: u64,
    pub signed_datetime: String,
    pub is_cached: bool,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DlssManifestSummary {
    pub updated_at: String,
    pub dlss: Vec<ManifestDllRecord>,
    pub dlss_g: Vec<ManifestDllRecord>,
    pub dlss_d: Vec<ManifestDllRecord>,
    pub xess: Vec<ManifestDllRecord>,
    pub fsr_31_dx12: Vec<ManifestDllRecord>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameArtwork {
    pub cover_data_uri: Option<String>,
    pub hero_data_uri: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DownloadProgressEvent {
    pub task_id: String,
    pub label: String,
    pub stage: String,
    pub downloaded_bytes: u64,
    pub total_bytes: Option<u64>,
    pub percent: Option<f64>,
    pub speed_bps: u64,
    pub attempt: u32,
    pub max_attempts: u32,
    #[serde(default)]
    pub detail: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AutoUpdateResult {
    pub status: String,
    pub version: Option<String>,
    pub package: Option<PackageInfo>,
    #[serde(default)]
    pub error: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppUpdateInfo {
    pub available: bool,
    pub current_version: String,
    pub latest_version: Option<String>,
    pub download_url: Option<String>,
    pub release_url: Option<String>,
    #[serde(default)]
    pub sha256sums_url: Option<String>,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum DlssPresetOverride {
    Default,
    Latest,
    PresetK,
    PresetJ,
    PresetE,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DlssPresetStatus {
    pub supported: bool,
    pub preset: DlssPresetOverride,
    pub has_driver_profile: bool,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum DlssMfgDriverOverride {
    Default,
    X2,
    X3,
    X4,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct DlssMfgDriverStatus {
    pub supported: bool,
    pub mode: DlssMfgDriverOverride,
    pub has_driver_profile: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct RestoreAllSummary {
    pub restored_frame_gen: usize,
    pub restored_dlls: usize,
    pub skipped: usize,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OptiScalerPackageInfo {
    pub version: String,
    pub root_dir: String,
    pub downloaded_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MfgUnlockerPackageInfo {
    pub version: String,
    pub dll_path: String,
    pub sha256: String,
    pub downloaded_at: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MfgUnlockerManifest {
    pub game_id: String,
    pub version: String,
    pub exe_dir: String,
    pub proxy_name: String,
    pub installed_at: String,
    pub backups: Vec<BackupRecord>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MfgUnlockerGameStatus {
    pub installed: bool,
    pub installed_version: Option<String>,
    pub active_proxy: Option<String>,
    pub recommended_proxy: String,
    pub available_proxies: Vec<String>,
    pub package_version: Option<String>,
    pub package_ready: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OptiScalerConfig {
    /// "fsr4" | "fsr31" | "xess" | "auto"
    pub upscaler: String,
    /// "auto" | "forceLite" (Fsr4ForceEnableInt8=3) | "forceFull" (Fsr4ForceEnableInt8=1) | "off"
    pub fsr4_int8_mode: String,
    /// "fsrfg" | "nukems" | "off"
    pub frame_gen: String,
    /// Whether to spoof NVIDIA DXGI (recommended true for AMD/Intel so DLSS inputs work)
    pub spoof_dxgi: bool,
    /// Show live FSR 4 verification watermark in-game
    pub watermark: bool,
    /// Proxy DLL filename (e.g., "dxgi.dll", "winmm.dll", "version.dll", "dbghelp.dll")
    pub proxy_name: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OptiScalerManifest {
    pub game_id: String,
    pub version: String,
    pub exe_dir: String,
    pub proxy_name: String,
    pub installed_files: Vec<String>,
    pub installed_dirs: Vec<String>,
    pub backups: Vec<BackupRecord>,
    pub config: OptiScalerConfig,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct OptiScalerGameStatus {
    pub installed: bool,
    pub installed_version: Option<String>,
    pub active_proxy: Option<String>,
    pub recommended_proxy: String,
    pub available_proxies: Vec<String>,
    pub config: OptiScalerConfig,
    pub engine_ready: bool,
    pub engine_version: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ArabicPatchEntry {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub steam_app_id: Option<String>,
    #[serde(default)]
    pub cover_url: Option<String>,
    #[serde(default)]
    pub translator: String,
    #[serde(default)]
    pub source_url: Option<String>,
    #[serde(default)]
    pub version: String,
    #[serde(default)]
    pub notes: String,
    pub download_url: String,
    #[serde(default)]
    pub sha256: Option<String>,
    #[serde(default)]
    pub install_subdir: String,
    #[serde(default)]
    pub archive_type: String,
    #[serde(default)]
    pub installer_exe: Option<String>,
    #[serde(default)]
    pub installer_exe_sha256: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ArabicInstallerLaunchResult {
    pub patch_key: String,
    pub launched_exe: String,
    pub archive_sha256: String,
    pub exe_sha256: String,
    pub defender_status: String,
    #[serde(default)]
    pub install_mode: String,
    #[serde(default)]
    pub done_message: Option<String>,
    #[serde(default)]
    pub manifest: Option<ArabicPatchManifest>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ArabicCatalog {
    #[serde(default)]
    pub schema_version: u32,
    #[serde(default)]
    pub updated_at: String,
    #[serde(default)]
    pub games: Vec<ArabicPatchEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ArabicPatchManifest {
    pub patch_key: String,
    pub game_name: String,
    pub game_root: String,
    pub install_dir: String,
    pub version: String,
    pub translator: String,
    pub installed_files: Vec<String>,
    pub backups: Vec<BackupRecord>,
    #[serde(default)]
    pub modified_files: Vec<String>,
    #[serde(default)]
    pub steam_app_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveFileEntry {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub title: String,
    #[serde(default)]
    pub steam_app_id: Option<String>,
    #[serde(default)]
    pub cover_url: Option<String>,
    #[serde(default)]
    pub author: String,
    #[serde(default)]
    pub source_url: Option<String>,
    #[serde(default)]
    pub version: String,
    #[serde(default)]
    pub notes: String,
    #[serde(default)]
    pub tags: Vec<String>,
    pub download_url: String,
    #[serde(default)]
    pub sha256: Option<String>,
    #[serde(default)]
    pub save_path: String,
    #[serde(default)]
    pub archive_type: String,
    #[serde(default)]
    pub steam_cloud_warning: bool,
    #[serde(default)]
    pub clean_before_extract: bool,
    #[serde(default)]
    pub expected_files: Vec<String>,
    #[serde(default)]
    pub rebind_steam_id: Option<String>,
    #[serde(default)]
    pub required_version: Option<String>,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveFileCatalog {
    #[serde(default)]
    pub schema_version: u32,
    #[serde(default)]
    pub updated_at: String,
    #[serde(default)]
    pub saves: Vec<SaveFileEntry>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SaveFileManifest {
    pub save_key: String,
    pub game_name: String,
    #[serde(default)]
    pub save_title: String,
    pub target_dir: String,
    #[serde(default)]
    pub version: String,
    #[serde(default)]
    pub author: String,
    #[serde(default)]
    pub installed_at: String,
    pub installed_files: Vec<String>,
    #[serde(default)]
    pub backup_zip_path: Option<String>,
    #[serde(default)]
    pub backups: Vec<BackupRecord>,
    #[serde(default)]
    pub steam_app_id: Option<String>,
    #[serde(default)]
    pub rebound_steam_id: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ResolvedSavePath {
    pub resolved_dir: Option<String>,
    pub exists: bool,
    #[serde(default)]
    pub candidate_dirs: Vec<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ModPrerequisiteStatus {
    pub id: String,
    pub name: String,
    pub description_ar: String,
    pub description_en: String,
    pub installed: bool,
    pub managed_by_frameshift: bool,
    pub auto_installable: bool,
    pub official_url: String,
    #[serde(default)]
    pub version: Option<String>,
    #[serde(default)]
    pub drop_hint_ar: Option<String>,
    #[serde(default)]
    pub drop_hint_en: Option<String>,
    #[serde(default)]
    pub use_case_ar: Option<String>,
    #[serde(default)]
    pub use_case_en: Option<String>,
    #[serde(default)]
    pub source_kind: String,
    #[serde(default)]
    pub is_shared_tool: bool,
    #[serde(default)]
    pub launch_path: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ModArchiveInspection {
    pub file_path: String,
    pub display_name: String,
    pub detected_kind: String,
    #[serde(default)]
    pub detected_engine_id: Option<String>,
    #[serde(default)]
    pub detected_engine_name: Option<String>,
    pub mod_format_label_ar: String,
    pub mod_format_label_en: String,
    #[serde(default)]
    pub required_prerequisites: Vec<ModPrerequisiteStatus>,
    #[serde(default)]
    pub missing_prerequisites: Vec<ModPrerequisiteStatus>,
    pub can_install_directly: bool,
    #[serde(default)]
    pub warning_ar: Option<String>,
    #[serde(default)]
    pub warning_en: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InstalledGameMod {
    pub mod_id: String,
    pub game_id: String,
    pub name: String,
    pub source_filename: String,
    pub route_label: String,
    pub target_dir: String,
    pub installed_at: String,
    #[serde(default)]
    pub is_prerequisite: bool,
    #[serde(default)]
    pub prerequisite_id: Option<String>,
    #[serde(default)]
    pub version: Option<String>,
    pub installed_files: Vec<String>,
    #[serde(default)]
    pub backups: Vec<BackupRecord>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct GameModStatus {
    pub profile_id: String,
    pub engine_label: String,
    pub nexus_url: String,
    pub nexus_direct_match: bool,
    pub supported_extensions: Vec<String>,
    pub install_destination_hint: String,
    #[serde(default)]
    pub online_warning_ar: Option<String>,
    #[serde(default)]
    pub online_warning_en: Option<String>,
    pub guide_note_ar: String,
    pub guide_note_en: String,
    #[serde(default)]
    pub allows_offline_mods: bool,
    #[serde(default)]
    pub cover_url: Option<String>,
    pub prerequisites: Vec<ModPrerequisiteStatus>,
    pub installed_mods: Vec<InstalledGameMod>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ModCatalogGame {
    pub profile_id: String,
    pub name: String,
    pub engine_label: String,
    pub nexus_url: String,
    #[serde(default)]
    pub steam_app_id: Option<String>,
    #[serde(default)]
    pub cover_url: Option<String>,
    pub install_destination_hint: String,
    #[serde(default)]
    pub online_warning_ar: Option<String>,
    #[serde(default)]
    pub online_warning_en: Option<String>,
    pub guide_note_ar: String,
    pub guide_note_en: String,
    #[serde(default)]
    pub allows_offline_mods: bool,
    pub prerequisites: Vec<ModPrerequisiteStatus>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CommunityAnnouncementItem {
    #[serde(default)]
    pub title_ar: String,
    #[serde(default)]
    pub detail_ar: String,
    #[serde(default)]
    pub title_en: String,
    #[serde(default)]
    pub detail_en: String,
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct CommunityAnnouncement {
    #[serde(default)]
    pub schema_version: u32,
    #[serde(default)]
    pub active: bool,
    #[serde(default)]
    pub id: String,
    #[serde(default)]
    pub title_ar: String,
    #[serde(default)]
    pub title_en: String,
    #[serde(default)]
    pub body_ar: String,
    #[serde(default)]
    pub body_en: String,
    #[serde(default)]
    pub items: Vec<CommunityAnnouncementItem>,
    #[serde(default)]
    pub action_label_ar: Option<String>,
    #[serde(default)]
    pub action_label_en: Option<String>,
    #[serde(default)]
    pub action_url: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageInfo {
    pub data_dir: String,
    pub backups_bytes: u64,
    pub cache_bytes: u64,
    pub defender_available: bool,
}
