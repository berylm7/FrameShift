import { invoke } from "@tauri-apps/api/core";
import { open, save } from "@tauri-apps/plugin-dialog";
import type {
  AppUpdateInfo,
  ArabicCatalog,
  ArabicInstallerLaunchResult,
  ArabicPatchEntry,
  ArabicPatchManifest,
  AutoUpdateResult,
  BootstrapState,
  CommunityAnnouncement,
  DlssManifestSummary,
  DlssMfgDriverOverride,
  DlssMfgDriverStatus,
  DlssPresetOverride,
  DlssPresetStatus,
  GameAnalysis,
  GameArtwork,
  GameEntry,
  GameModStatus,
  GameSwappableDll,
  IniConfig,
  LogDiagnostics,
  ManifestDllRecord,
  MfgUnlockerGameStatus,
  ModArchiveInspection,
  ModCatalogGame,
  OptiScalerConfig,
  OptiScalerGameStatus,
  PackageInfo,
  PresetKind,
  ResolvedSavePath,
  RestoreAllSummary,
  SaveFileCatalog,
  SaveFileManifest,
  StorageInfo,
  SwappableDllKind,
} from "./types";

export const api = {
  getBootstrapState: () => invoke<BootstrapState>("get_bootstrap_state"),
  markWhatsNewSeen: (version: string) =>
    invoke<void>("mark_whats_new_seen", { version }),
  setLanguage: (language: "ar" | "en") =>
    invoke<void>("set_language", { language }),
  importPackage: (zipPath: string) =>
    invoke<PackageInfo>("import_package", { zipPath }),
  autoSyncEnginePackage: (force: boolean) =>
    invoke<AutoUpdateResult>("auto_sync_engine_package", { force }),
  getOptiScalerStatus: (gameId: string) =>
    invoke<OptiScalerGameStatus>("get_optiscaler_status_cmd", { gameId }),
  installOptiScaler: (gameId: string, config: OptiScalerConfig) =>
    invoke<OptiScalerGameStatus>("install_optiscaler_cmd", { gameId, config }),
  uninstallOptiScaler: (gameId: string) =>
    invoke<OptiScalerGameStatus>("uninstall_optiscaler_cmd", { gameId }),
  getMfgUnlockerStatus: (gameId: string) =>
    invoke<MfgUnlockerGameStatus>("get_mfg_unlocker_status_cmd", { gameId }),
  installMfgUnlocker: (gameId: string, proxyName: string) =>
    invoke<MfgUnlockerGameStatus>("install_mfg_unlocker_cmd", {
      gameId,
      proxyName,
    }),
  uninstallMfgUnlocker: (gameId: string) =>
    invoke<MfgUnlockerGameStatus>("uninstall_mfg_unlocker_cmd", { gameId }),
  getArabicCatalog: (forceRefresh: boolean) =>
    invoke<ArabicCatalog>("get_arabic_catalog_cmd", { forceRefresh }),
  getInstalledArabicPatches: () =>
    invoke<ArabicPatchManifest[]>("get_installed_arabic_patches_cmd"),
  installArabicPatch: (entry: ArabicPatchEntry, gameRoot: string) =>
    invoke<ArabicPatchManifest>("install_arabic_patch_cmd", {
      entry,
      gameRoot,
    }),
  runArabicInstaller: (entry: ArabicPatchEntry, gameRoot: string | null) =>
    invoke<ArabicInstallerLaunchResult>("run_arabic_installer_cmd", {
      entry,
      gameRoot,
    }),
  installLocalArabicPatch: (args: {
    patchPath: string;
    gameRoot: string;
    gameName: string;
    gameId: string;
  }) => invoke<ArabicPatchManifest>("install_local_arabic_patch_cmd", args),
  uninstallArabicPatch: (patchKey: string) =>
    invoke<void>("uninstall_arabic_patch_cmd", { patchKey }),
  getSaveCatalog: (forceRefresh: boolean) =>
    invoke<SaveFileCatalog>("get_save_catalog_cmd", { forceRefresh }),
  getCommunityAnnouncement: () =>
    invoke<CommunityAnnouncement | null>("get_community_announcement_cmd"),
  getInstalledSaves: () =>
    invoke<SaveFileManifest[]>("get_installed_saves_cmd"),
  resolveSavePath: (
    savePath: string,
    steamAppId: string | null,
    gameRoot: string | null
  ) =>
    invoke<ResolvedSavePath>("resolve_save_path_cmd", {
      savePath,
      steamAppId,
      gameRoot,
    }),
  installSaveFile: (
    entryId: string,
    targetDir: string,
    gameId: string | null
  ) =>
    invoke<SaveFileManifest>("install_save_file_cmd", {
      entryId,
      targetDir,
      gameId,
    }),
  installLocalSaveFile: (args: {
    savePath: string;
    targetDir: string;
    gameName: string;
    saveTitle: string;
    saveId: string;
  }) => invoke<SaveFileManifest>("install_local_save_file_cmd", args),
  restoreSaveFile: (saveKey: string) =>
    invoke<void>("restore_save_file_cmd", { saveKey }),
  exportSaveFolder: (sourceDir: string, destZipPath: string) =>
    invoke<number>("export_save_folder_cmd", { sourceDir, destZipPath }),
  getModCatalog: () => invoke<ModCatalogGame[]>("get_mod_catalog_cmd"),
  syncModEnginesDb: (forceRefresh: boolean) =>
    invoke<number>("sync_mod_engines_db_cmd", { forceRefresh }),
  getGameModStatus: (gameId: string) =>
    invoke<GameModStatus>("get_game_mod_status_cmd", { gameId }),
  inspectGameModFile: (gameId: string, filePath: string) =>
    invoke<ModArchiveInspection>("inspect_game_mod_file_cmd", {
      gameId,
      filePath,
    }),
  launchModTool: (toolPath: string) =>
    invoke<void>("launch_mod_tool_cmd", { toolPath }),
  installGameModFile: (gameId: string, filePath: string) =>
    invoke<GameModStatus>("install_game_mod_file_cmd", { gameId, filePath }),
  installModPrerequisite: (gameId: string, prerequisiteId: string) =>
    invoke<GameModStatus>("install_mod_prerequisite_cmd", {
      gameId,
      prerequisiteId,
    }),
  uninstallGameModEntry: (gameId: string, modId: string) =>
    invoke<GameModStatus>("uninstall_game_mod_entry_cmd", { gameId, modId }),
  scanGames: () => invoke<GameEntry[]>("scan_games"),
  addManualGame: (inputPath: string) =>
    invoke<GameEntry>("add_manual_game", { inputPath }),
  removeGame: (gameId: string) => invoke<void>("remove_game", { gameId }),
  setCustomScanDirs: (dirs: string[]) =>
    invoke<GameEntry[]>("set_custom_scan_dirs", { dirs }),
  setGameExe: (gameId: string, exePath: string) =>
    invoke<GameEntry>("set_game_exe", { gameId, exePath }),
  analyzeGame: (gameId: string) =>
    invoke<GameAnalysis>("analyze_game_cmd", { gameId }),
  getGameArtwork: (gameId: string) =>
    invoke<GameArtwork>("get_game_artwork", { gameId }),
  getPresetConfig: (preset: PresetKind) =>
    invoke<IniConfig>("get_preset_config", { preset }),
  installGameMod: (args: {
    gameId: string;
    proxyName: string;
    config: IniConfig;
    confirmAnticheat: boolean;
    allowBackupForeign: boolean;
    upgradeGenARuntime?: boolean;
  }) => invoke<GameAnalysis>("install_game_mod", args),
  applyGameIni: (gameId: string, config: IniConfig) =>
    invoke<GameAnalysis>("apply_game_ini", { gameId, config }),
  upgradeGameMod: (gameId: string) =>
    invoke<GameAnalysis>("upgrade_game_mod", { gameId }),
  switchGameProxy: (
    gameId: string,
    newProxy: string,
    allowBackupForeign: boolean
  ) =>
    invoke<GameAnalysis>("switch_game_proxy", {
      gameId,
      newProxy,
      allowBackupForeign,
    }),
  uninstallGameMod: (gameId: string) =>
    invoke<GameAnalysis>("uninstall_game_mod", { gameId }),
  inspectGameLog: (gameId: string) =>
    invoke<LogDiagnostics>("inspect_game_log_cmd", { gameId }),
  getDlssManifest: (forceRefresh: boolean) =>
    invoke<DlssManifestSummary>("get_dlss_manifest", { forceRefresh }),
  scanGameDlssDlls: (gameId: string) =>
    invoke<GameSwappableDll[]>("scan_game_dlss_dlls", { gameId }),
  swapGameDlss: (args: {
    gameId: string;
    targetPath: string;
    record: ManifestDllRecord;
  }) => invoke<GameSwappableDll[]>("swap_game_dlss_cmd", args),
  restoreGameDlss: (args: {
    gameId: string;
    kind: SwappableDllKind;
    targetPath: string;
  }) => invoke<GameSwappableDll[]>("restore_game_dlss_cmd", args),
  openFolder: (path: string) => invoke<void>("open_folder", { path }),
  launchGame: (exePath: string, gameId?: string) =>
    invoke<void>("launch_game", { exePath, gameId: gameId ?? null }),
  openExternalUrl: (url: string) => invoke<void>("open_external_url", { url }),
  openHagsSettings: () => invoke<void>("open_hags_settings"),
  checkAppUpdate: () => invoke<AppUpdateInfo>("check_app_update_cmd"),
  installAppUpdate: (downloadUrl: string) =>
    invoke<void>("install_app_update_cmd", { downloadUrl }),
  getGameDlssPreset: (gameId: string) =>
    invoke<DlssPresetStatus>("get_game_dlss_preset_cmd", { gameId }),
  setGameDlssPreset: (gameId: string, preset: DlssPresetOverride) =>
    invoke<DlssPresetStatus>("set_game_dlss_preset_cmd", { gameId, preset }),
  getGameDlssMfgOverride: (gameId: string) =>
    invoke<DlssMfgDriverStatus>("get_game_dlss_mfg_override_cmd", { gameId }),
  setGameDlssMfgOverride: (gameId: string, mode: DlssMfgDriverOverride) =>
    invoke<DlssMfgDriverStatus>("set_game_dlss_mfg_override_cmd", {
      gameId,
      mode,
    }),
  restoreAllGames: () => invoke<RestoreAllSummary>("restore_all_games_cmd"),
  getStorageInfo: () => invoke<StorageInfo>("get_storage_info_cmd"),
  clearAppCache: () => invoke<StorageInfo>("clear_app_cache_cmd"),

  pickFolder: async (title: string): Promise<string | null> => {
    const selected = await open({ directory: true, multiple: false, title });
    return typeof selected === "string" ? selected : null;
  },
  pickArabicPatchFile: async (title: string): Promise<string | null> => {
    const selected = await open({
      directory: false,
      multiple: false,
      title,
      filters: [
        { name: "Arabic Patch", extensions: ["zip", "7z", "pak"] },
      ],
    });
    return typeof selected === "string" ? selected : null;
  },
  pickSaveFile: async (title: string): Promise<string | null> => {
    const selected = await open({
      directory: false,
      multiple: false,
      title,
      filters: [
        {
          name: "Save Files",
          extensions: ["zip", "7z", "sav", "sl2", "dat", "bin", "slot", "save"],
        },
        { name: "All Files", extensions: ["*"] },
      ],
    });
    return typeof selected === "string" ? selected : null;
  },
  pickSaveExportZip: async (
    title: string,
    defaultName: string
  ): Promise<string | null> => {
    const selected = await save({
      title,
      defaultPath: defaultName,
      filters: [{ name: "ZIP Archive", extensions: ["zip"] }],
    });
    return typeof selected === "string" ? selected : null;
  },
  pickModFile: async (title: string): Promise<string | null> => {
    const selected = await open({
      directory: false,
      multiple: false,
      title,
      filters: [
        {
          name: "Mod Archives & Files",
          extensions: [
            "zip",
            "7z",
            "rar",
            "pak",
            "ucas",
            "utoc",
            "dcx",
            "psarc",
            "pack",
            "sdkmod",
            "package",
            "ts4script",
            "stage",
            "smpcmod",
            "suit",
            "bin",
            "jar",
            "tmod",
            "fbmod",
            "mgsv",
            "asi",
            "lua",
            "archive",
            "xl",
            "reds",
            "esp",
            "esm",
            "esl",
            "ba2",
            "bsa",
            "cs",
            "dll",
          ],
        },
        { name: "All Files", extensions: ["*"] },
      ],
    });
    return typeof selected === "string" ? selected : null;
  },
};
