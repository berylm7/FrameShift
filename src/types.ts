export type GpuTier =
  | "rtx30Sm86"
  | "rtx20Sm75"
  | "rtx40Ada"
  | "rtx50Blackwell"
  | "unsupported";
export type HagsStatus = "enabled" | "disabled" | "unknown";

export type GpuFamily =
  | "nvidiaRtx"
  | "nvidiaGtx16"
  | "nvidiaGtx"
  | "amdRdna4"
  | "amdRdna3"
  | "amdRdna2"
  | "amdRdna1"
  | "amdOther"
  | "intelArc"
  | "unknown";

export interface SystemReadiness {
  gpuName: string;
  gpuTier: GpuTier;
  gpuFamily: GpuFamily;
  driverVersion: number | null;
  driverVersionRaw: string | null;
  driverMeetsFloor: boolean;
  hags: HagsStatus;
}

export interface PackageCapabilities {
  hasXefg: boolean;
  hasSr: boolean;
  hasRr: boolean;
}

export interface PackageInfo {
  id: string;
  label: string;
  version: string;
  rootDir: string;
  sourceZip: string | null;
  importedAt: string;
  capabilities: PackageCapabilities;
  availableProxies: string[];
  proxyHashes: Record<string, string>;
  backendHash: string;
}

export type GameSource =
  | "steam"
  | "epic"
  | "gog"
  | "xbox"
  | "customFolder"
  | "manual";

export type GraphicsApi = "d3d12" | "vulkanOnly" | "unknown";
export type DlssgGeneration = "genB" | "genA" | "notFound" | "unknown";

export type ProxyRole =
  | { kind: "available" }
  | { kind: "installedCurrent" }
  | { kind: "legacyDlssgProxy" }
  | { kind: "foreignConflict"; label: string | null };

export interface ProxyCandidate {
  name: string;
  imported: boolean;
  renderPath: boolean;
  excludedForVulkan: boolean;
  availableInPackage: boolean;
  role: ProxyRole;
}

export interface ProxyRecommendation {
  proxyName: string;
  reasonCode: string;
  skippedConflicts: string[];
  candidates: ProxyCandidate[];
}

export type AntiCheatTier = "none" | "hybridWarning" | "onlineBlocked";

export interface AntiCheatStatus {
  detected: boolean;
  names: string[];
  tier?: AntiCheatTier;
}

export function isOnlineBlocked(ac?: AntiCheatStatus | null): boolean {
  if (!ac?.detected) return false;
  return ac.tier === "onlineBlocked";
}

export function isHybridWarning(ac?: AntiCheatStatus | null): boolean {
  if (!ac?.detected) return false;
  return ac.tier === "hybridWarning";
}

export interface IniConfig {
  enabled: boolean;
  engine: "DLSS" | "XeSS" | string;
  maxGeneratedFrames: number;
  dlssgOptimized: number;
  dlssgMode: "Quality" | "Performance" | string;
  dlssgPreset: "A" | "B" | "C" | string;
  xefgMode: "Quality" | "Performance" | string;
  xefgFlowResolution: "Coarse" | "Middle" | "Fine" | "CoarseAt4K" | string;
  xefgUseHudless: "Auto" | "0" | "1" | string;
  srMode: string;
  rrMode: string;
  runtimeMode: string;
  loggingLevel: number;
  loggingDirectory: string;
  debugHud: boolean;
  toggleOfficialKey: string | null;
  markerScale: number;
  frameTiming: boolean;
  spoofArchToGame: "Auto" | "1" | "0" | string;
  spoofArchValue: "Auto" | "Ada" | "Blackwell" | string;
  extraKeys: Record<string, Record<string, string>>;
}

export interface GameAnalysis {
  exePath: string;
  exeDir: string;
  graphicsApi: GraphicsApi;
  dlssgGeneration: DlssgGeneration;
  dlssgVersion: string | null;
  dlssgPath: string | null;
  hasDlssSr: boolean;
  hasStreamline: boolean;
  anticheat: AntiCheatStatus;
  foreignMods: string[];
  installed: boolean;
  installedExternal: boolean;
  installedProxy: string | null;
  installedPackageId: string | null;
  needsUpgrade: boolean;
  legacyProxies: string[];
  recommendation: ProxyRecommendation;
  currentIni: IniConfig | null;
  iniMigrationNotices: string[];
  hasSwappedDlls?: boolean;
}

export interface GameEntry {
  id: string;
  name: string;
  source: GameSource;
  rootDir: string;
  exePath: string;
  candidateExes: string[];
  steamAppId?: string | null;
  anticheat?: AntiCheatStatus;
}

export interface GameArtwork {
  coverDataUri: string | null;
  heroDataUri: string | null;
}

export type SwappableDllKind =
  | "dlss"
  | "dlssG"
  | "dlssD"
  | "xess"
  | "fsr31Dx12";

export interface GameSwappableDll {
  kind: SwappableDllKind;
  filename: string;
  path: string;
  currentVersion: string | null;
  md5Hash: string;
  hasBackup: boolean;
  originalVersion: string | null;
}

export interface ManifestDllRecord {
  kind: SwappableDllKind;
  version: string;
  versionNumber: number;
  md5Hash: string;
  zipMd5Hash: string;
  downloadUrl: string;
  fileSize: number;
  zipFileSize: number;
  signedDatetime: string;
  isCached: boolean;
}

export interface DlssManifestSummary {
  updatedAt: string;
  dlss: ManifestDllRecord[];
  dlssG: ManifestDllRecord[];
  dlssD: ManifestDllRecord[];
  xess: ManifestDllRecord[];
  fsr31Dx12: ManifestDllRecord[];
}

export type LogVerdict =
  | "working"
  | "proxyNotLoaded"
  | "blockedByEnvironment"
  | "blockedByGameGenA"
  | "configError"
  | "backendError"
  | "crashDetected"
  | "noLogYet";

export interface LogIssue {
  code: string;
  severity: string;
  detail: string;
}

export interface LogDiagnostics {
  logPath: string;
  exists: boolean;
  verdict: LogVerdict;
  exeName: string;
  sessionPid: number | null;
  activeProxy: string | null;
  standbyProxies: string[];
  runtimeRedirected: boolean;
  backendOk: boolean;
  installActive: boolean;
  cleanExit: boolean;
  evaluates: number | null;
  issues: LogIssue[];
  recentLines: string[];
}

export interface BootstrapState {
  system: SystemReadiness;
  language: "ar" | "en";
  appVersion: string;
  lastSeenAppVersion: string | null;
  activePackageId: string | null;
  packages: PackageInfo[];
  detectedDownloadZips: string[];
  customScanDirs: string[];
  games: GameEntry[];
}

export interface DownloadProgressEvent {
  taskId: string;
  label: string;
  stage:
    | "connecting"
    | "downloading"
    | "retrying"
    | "verifying"
    | "extracting"
    | "done"
    | "error"
    | string;
  downloadedBytes: number;
  totalBytes: number | null;
  percent: number | null;
  speedBps: number;
  attempt: number;
  maxAttempts: number;
  detail?: string | null;
}

export interface AutoUpdateResult {
  status: "up_to_date" | "updated" | "offline";
  version: string | null;
  package: PackageInfo | null;
  error?: string | null;
}

export interface AppUpdateInfo {
  available: boolean;
  currentVersion: string;
  latestVersion: string | null;
  downloadUrl: string | null;
  releaseUrl: string | null;
  sha256sumsUrl?: string | null;
}

export type DlssPresetOverride =
  | "default"
  | "latest"
  | "presetK"
  | "presetJ"
  | "presetE";

export interface DlssPresetStatus {
  supported: boolean;
  preset: DlssPresetOverride;
  hasDriverProfile: boolean;
}

export type DlssMfgDriverOverride = "default" | "x2" | "x3" | "x4";

export interface DlssMfgDriverStatus {
  supported: boolean;
  mode: DlssMfgDriverOverride;
  hasDriverProfile: boolean;
}

export interface RestoreAllSummary {
  restoredFrameGen: number;
  restoredDlls: number;
  skipped: number;
}

export interface OptiScalerPackageInfo {
  version: string;
  rootDir: string;
  downloadedAt: string;
}

export interface MfgUnlockerPackageInfo {
  version: string;
  dllPath: string;
  sha256: string;
  downloadedAt: string;
}

export interface MfgUnlockerGameStatus {
  installed: boolean;
  installedVersion: string | null;
  activeProxy: string | null;
  recommendedProxy: string;
  availableProxies: string[];
  packageVersion: string | null;
  packageReady: boolean;
}

export interface OptiScalerConfig {
  upscaler: "fsr4" | "fsr31" | "xess" | "auto";
  fsr4Int8Mode: "auto" | "forceLite" | "forceFull" | "off";
  frameGen: "fsrfg" | "nukems" | "off";
  spoofDxgi: boolean;
  watermark: boolean;
  proxyName: string;
}

export interface OptiScalerGameStatus {
  installed: boolean;
  installedVersion: string | null;
  activeProxy: string | null;
  recommendedProxy: string;
  availableProxies: string[];
  config: OptiScalerConfig;
  engineReady: boolean;
  engineVersion: string | null;
}

export interface ArabicPatchEntry {
  id: string;
  name: string;
  steamAppId: string | null;
  coverUrl: string | null;
  translator: string;
  sourceUrl: string | null;
  version: string;
  notes: string;
  downloadUrl: string;
  sha256: string | null;
  installSubdir: string;
  archiveType: string;
  installerExe?: string | null;
  installerExeSha256?: string | null;
}

export interface ArabicInstallerLaunchResult {
  patchKey: string;
  launchedExe: string;
  archiveSha256: string;
  exeSha256: string;
  defenderStatus: string;
  installMode?: string;
  doneMessage?: string | null;
  manifest?: ArabicPatchManifest | null;
}

export interface ArabicCatalog {
  schemaVersion: number;
  updatedAt: string;
  games: ArabicPatchEntry[];
}

export interface ArabicPatchManifest {
  patchKey: string;
  gameName: string;
  gameRoot: string;
  installDir: string;
  version: string;
  translator: string;
  installedFiles: string[];
  backups: {
    filename: string;
    backupPath: string;
    targetPath?: string | null;
  }[];
  modifiedFiles?: string[];
  steamAppId?: string | null;
}

export interface SaveFileEntry {
  id: string;
  name: string;
  title: string;
  steamAppId: string | null;
  coverUrl: string | null;
  author: string;
  sourceUrl: string | null;
  version: string;
  notes: string;
  tags: string[];
  downloadUrl: string;
  sha256: string | null;
  savePath: string;
  archiveType: string;
  steamCloudWarning: boolean;
  cleanBeforeExtract?: boolean;
  expectedFiles?: string[];
  rebindSteamId?: string | null;
  requiredVersion?: string | null;
}

export interface SaveFileCatalog {
  schemaVersion: number;
  updatedAt: string;
  saves: SaveFileEntry[];
}

export interface SaveFileManifest {
  saveKey: string;
  gameName: string;
  saveTitle: string;
  targetDir: string;
  version: string;
  author: string;
  installedAt: string;
  installedFiles: string[];
  backupZipPath?: string | null;
  backups: {
    filename: string;
    backupPath: string;
    targetPath?: string | null;
  }[];
  steamAppId?: string | null;
  reboundSteamId?: string | null;
}

export interface ResolvedSavePath {
  resolvedDir: string | null;
  exists: boolean;
  candidateDirs?: string[];
}

export interface ModPrerequisiteStatus {
  id: string;
  name: string;
  descriptionAr: string;
  descriptionEn: string;
  installed: boolean;
  managedByFrameshift: boolean;
  autoInstallable: boolean;
  officialUrl: string;
  version?: string | null;
  dropHintAr?: string | null;
  dropHintEn?: string | null;
  useCaseAr?: string | null;
  useCaseEn?: string | null;
  sourceKind?: string;
  isSharedTool?: boolean;
  launchPath?: string | null;
}

export interface ModArchiveInspection {
  filePath: string;
  displayName: string;
  detectedKind: "mod_engine" | "game_mod" | string;
  detectedEngineId?: string | null;
  detectedEngineName?: string | null;
  modFormatLabelAr: string;
  modFormatLabelEn: string;
  requiredPrerequisites: ModPrerequisiteStatus[];
  missingPrerequisites: ModPrerequisiteStatus[];
  canInstallDirectly: boolean;
  warningAr?: string | null;
  warningEn?: string | null;
}

export interface InstalledGameMod {
  modId: string;
  gameId: string;
  name: string;
  sourceFilename: string;
  routeLabel: string;
  targetDir: string;
  installedAt: string;
  isPrerequisite: boolean;
  prerequisiteId?: string | null;
  version?: string | null;
  installedFiles: string[];
  backups: {
    filename: string;
    backupPath: string;
    targetPath?: string | null;
  }[];
}

export interface GameModStatus {
  profileId: string;
  engineLabel: string;
  nexusUrl: string;
  nexusDirectMatch: boolean;
  supportedExtensions: string[];
  installDestinationHint: string;
  onlineWarningAr?: string | null;
  onlineWarningEn?: string | null;
  guideNoteAr: string;
  guideNoteEn: string;
  allowsOfflineMods?: boolean;
  coverUrl?: string | null;
  prerequisites: ModPrerequisiteStatus[];
  installedMods: InstalledGameMod[];
}

export interface ModCatalogGame {
  profileId: string;
  name: string;
  engineLabel: string;
  nexusUrl: string;
  steamAppId?: string | null;
  coverUrl?: string | null;
  installDestinationHint: string;
  onlineWarningAr?: string | null;
  onlineWarningEn?: string | null;
  guideNoteAr: string;
  guideNoteEn: string;
  allowsOfflineMods?: boolean;
  prerequisites: ModPrerequisiteStatus[];
}

const STEAM_HASHED_COVER_OVERRIDES: Record<string, string> = {
  "2623190":
    "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/2623190/a7cee9165bb1bfc092c390c5cff215ce0e381dfc/header.jpg",
  "3751260":
    "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3751260/a7062f3b59d491c2678e3fd7ce2672858e480641/header.jpg",
  "3717330":
    "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3717330/07bf98df23eb154febbf878a79ff02b915b6cc43/header.jpg",
  "3717340":
    "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/3717340/894621031b664c828e8114c42934a098e38d182b/header.jpg",
};

export function resolveSteamCoverUrl(
  steamAppId?: string | null,
  explicitCoverUrl?: string | null
): string | null {
  const safeExplicit =
    explicitCoverUrl && explicitCoverUrl.trim().startsWith("https://")
      ? explicitCoverUrl.trim()
      : null;
  if (safeExplicit) return safeExplicit;
  const sid = steamAppId?.trim();
  if (!sid || !/^\d+$/.test(sid)) return null;
  return (
    STEAM_HASHED_COVER_OVERRIDES[sid] ??
    `https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/${sid}/header.jpg`
  );
}

export interface CommunityAnnouncementItem {
  titleAr: string;
  detailAr: string;
  titleEn: string;
  detailEn: string;
}

export interface CommunityAnnouncement {
  schemaVersion: number;
  active: boolean;
  id: string;
  titleAr: string;
  titleEn: string;
  bodyAr: string;
  bodyEn: string;
  items: CommunityAnnouncementItem[];
  actionLabelAr?: string | null;
  actionLabelEn?: string | null;
  actionUrl?: string | null;
}

export type PresetKind = "recommended" | "maxPerformance" | "xess4x";

export interface StorageInfo {
  dataDir: string;
  backupsBytes: number;
  cacheBytes: number;
  defenderAvailable: boolean;
}

export type AppSection = "library" | "arabic" | "saves" | "mods" | "settings";
export type UiTheme = "charcoal" | "oled";
export type UiAccent = "auto" | "green" | "red" | "blue" | "neutral";

export interface UiPreferences {
  theme: UiTheme;
  accent: UiAccent;
  defaultSection: "library" | "arabic" | "saves" | "mods";
  showCatalogUpdates: boolean;
  hideBlockedGames: boolean;
}
