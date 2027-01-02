export type Lang = "ar" | "en";

export interface Dictionary {
  appName: string;
  navLibrary: string;
  navArabic: string;
  navSaves: string;
  navMods: string;
  backToLibrary: string;
  tabFrameGen: string;
  tabOptiScaler: string;
  tabDlssSwapper: string;
  systemReady: string;
  systemAttention: string;
  driver: string;
  hagsOn: string;
  hagsOff: string;
  hagsUnknown: string;
  scanGames: string;
  addGame: string;
  addFolder: string;
  customFolders: string;
  addScanFolder: string;
  searchGames: string;
  filterAll: string;
  filterSafe: string;
  filterInstalled: string;
  emptyLibraryTitle: string;
  emptyLibraryHint: string;
  dropOverlayTitle: string;
  dropOverlaySub: string;
  arabicDropOverlayTitle: string;
  arabicDropOverlaySub: string;
  savesDropOverlayTitle: string;
  savesDropOverlaySub: string;
  modsGridDropOverlayTitle: string;
  modsGridDropOverlaySub: string;
  toastDropSelectModGameFirst: string;
  toastDropModGameUnsupported: string;
  toastDropNotEngineZip: string;
  toastDropArabicUnsupportedExt: string;
  installedBadge: string;
  installedExternalBadge: string;
  notInstalledBadge: string;
  blockedBadge: string;
  hybridBadge: string;
  upgradeAvailable: string;
  upgradeNow: string;
  antiCheatBlockedTitle: string;
  antiCheatBlockedBody: string;
  antiCheatDetectedLabel: string;
  antiCheatSafeNote: string;
  hybridWarningTitle: string;
  hybridWarningBody: string;
  hybridWarningShort: string;
  checkUpdatesButton: string;
  checkingUpdatesButton: string;
  updateAvailableButton: string;
  toastUpToDate: string;
  toastUpdateCheckFailed: string;
  toastUpdateAvailableFound: string;
  toastGamesRefreshed: string;
  arabicSectionInstalled: string;
  arabicSectionCatalog: string;
  genAUpgradeNote: string;
  genAUpgradeToggle: string;
  vulkanWarning: string;
  legacyCleanupNotice: string;
  exeLabel: string;
  changeExe: string;
  openFolder: string;
  launchGame: string;
  removeGame: string;
  modeSectionTitle: string;
  presetRecommended: string;
  presetRecommendedDesc: string;
  presetMaxPerf: string;
  presetMaxPerfDesc: string;
  presetXess: string;
  presetXessDesc: string;
  multiplierLabel: string;
  gameDefault: string;
  summaryTitle: string;
  summaryProxy: string;
  summaryPackage: string;
  summaryApi: string;
  advancedSectionToggle: string;
  proxySectionTitle: string;
  proxyReasons: Record<string, string>;
  proxyImported: string;
  proxyAvailable: string;
  proxyActive: string;
  proxyConflict: string;
  proxyVulkanSkip: string;
  switchNextProxy: string;
  allowBackupForeign: string;
  dlssTierLabel: string;
  dlssTier0: string;
  dlssTier1: string;
  dlssTier2: string;
  dlssTier3: string;
  presetLabel: string;
  presetA: string;
  presetB: string;
  presetC: string;
  flowResLabel: string;
  srLabel: string;
  rrLabel: string;
  packMissingSr: string;
  packMissingRr: string;
  debugHudLabel: string;
  toggleKeyLabel: string;
  logLevelLabel: string;
  logLevel0: string;
  logLevel1: string;
  logLevel2: string;
  logLevel3: string;
  installAction: string;
  applyConfigAction: string;
  uninstallAction: string;
  checkLogAction: string;
  installing: string;
  saving: string;
  uninstalling: string;
  swapperTitle: string;
  swapperSubtitle: string;
  swapperBenefitNote: string;
  fgNativeRequirementTitle: string;
  fgNativeRequirementBody: string;
  fgNotFoundWarningTitle: string;
  fgNotFoundWarningBody: string;
  arabicUsageGuideTitle: string;
  arabicUsageGuideBody: string;
  sectionNewArabicTitle: string;
  sectionNewSavesTitle: string;
  sectionNewModsTitle: string;
  sectionNewSubtitle: string;
  sectionNewDismiss: string;
  sectionNewArabicItemDetail: string;
  sectionNewModItemDetail: string;
  announcementFallbackTitle: string;
  swapperRefreshList: string;
  swapperLoadingManifest: string;
  swapperNoDllsFound: string;
  swapperCurrentVer: string;
  swapperOriginalVer: string;
  swapperChooseVer: string;
  swapperApply: string;
  swapperSwapping: string;
  swapperRestore: string;
  swapperRestoring: string;
  swapperCached: string;
  swapperKindLabels: Record<string, string>;
  logDrawerTitle: string;
  refreshLog: string;
  close: string;
  logVerdicts: Record<string, string>;
  logIssueMessages: Record<string, string>;
  logActiveProxy: string;
  logRuntimeRedirect: string;
  logBackendStatus: string;
  logEvaluates: string;
  logNotFoundHint: string;
  enableLevel2Hint: string;
  sourceLabels: Record<string, string>;
  toastInstalled: string;
  toastConfigSaved: string;
  toastUpgraded: string;
  toastProxySwitched: string;
  toastUninstalled: string;
  toastPackageImported: string;
  toastGameAdded: string;
  toastGameAddedBlocked: string;
  toastDllSwapped: string;
  toastDllRestored: string;
  engineSyncingHint: string;
  toastEngineAutoUpdated: string;
  toastEngineOfflineNeeded: string;
  supportButton: string;
  discordButton: string;
  discordTooltip: string;
  discordModalHeading: string;
  discordModalDesc: string;
  discordModalAction: string;
  supportTitle: string;
  supportSubtitle: string;
  supportKofiAction: string;
  supportKofiHint: string;
  supportDirectTransfers: string;
  supportCopy: string;
  supportCopied: string;
  supportRedotNote: string;
  supportBinanceNote: string;
  appUpdateAvailable: string;
  appUpdateNow: string;
  appUpdating: string;
  dlStageConnecting: string;
  dlStageDownloading: string;
  dlStageRetrying: string;
  dlStageVerifying: string;
  dlStageExtracting: string;
  whatsNewTitle: string;
  whatsNewSubtitle: string;
  whatsNewDismiss: string;
  hagsFixBanner: string;
  hagsFixButton: string;
  dlss4PresetTitle: string;
  dlss4PresetSubtitle: string;
  dlss4PresetDefault: string;
  dlss4PresetLatest: string;
  dlss4PresetK: string;
  dlss4PresetJ: string;
  dlss4PresetE: string;
  toastDlssPresetSaved: string;
  restoreAllAction: string;
  restoreAllConfirm: string;
  restoringAll: string;
  toastRestoredAll: string;
  optiUpscalerTitle: string;
  optiFsr4Title: string;
  optiFsr4Desc: string;
  optiFsr31Title: string;
  optiFsr31Desc: string;
  optiXessTitle: string;
  optiXessDesc: string;
  optiInt8Title: string;
  optiInt8Auto: string;
  optiInt8Lite: string;
  optiInt8Full: string;
  optiFgTitle: string;
  optiFgFsr: string;
  optiFgNukem: string;
  optiFgOff: string;
  optiSpoofLabel: string;
  optiWatermarkLabel: string;
  optiProxyLabel: string;
  optiInstallAction: string;
  optiInstalling: string;
  optiCredit: string;
  optiGpuNoteRdna4: string;
  optiGpuNoteRdna23: string;
  optiGpuNoteRdna1: string;
  optiGpuNoteGtx16: string;
  optiGpuNoteGtxLegacy: string;
  optiGpuNoteLegacy: string;
  optiGpuNoteRtx: string;
  optiFsr31RecTitle: string;
  optiFsr4ExperimentalTitle: string;
  optiGtxGuideTitle: string;
  optiGtxGuideSteps: string;
  toastOptiInstalled: string;
  toastOptiUninstalled: string;
  arabicPageTitle: string;
  arabicPageSubtitle: string;
  arabicSearchPlaceholder: string;
  arabicRefresh: string;
  arabicInstallLocal: string;
  arabicLocalSelectGame: string;
  arabicLocalPickPatch: string;
  arabicEmptyTitle: string;
  arabicEmptyDesc: string;
  arabicFooterNotice: string;
  arabicInstalledBadge: string;
  arabicDetectedOnPc: string;
  arabicInstallAction: string;
  arabicPickFolderAndInstall: string;
  arabicInstalling: string;
  arabicRemoveAction: string;
  arabicRemoving: string;
  arabicTranslatorPrefix: string;
  arabicSourceLink: string;
  arabicInstalledLocalTitle: string;
  arabicRunInstallerAction: string;
  arabicRunningInstaller: string;
  arabicDefenderThreatTitle: string;
  arabicDefenderThreatDesc: string;
  arabicDefenderUnavailableTitle: string;
  arabicDefenderUnavailableDesc: string;
  arabicDefenderHint: string;
  arabicOpenOfficialSource: string;
  arabicInstallNotesTitle: string;
  toastArabicInstalled: string;
  toastArabicInstallerLaunched: string;
  toastArabicRemoved: string;
  savesPageTitle: string;
  savesPageSubtitle: string;
  savesSearchPlaceholder: string;
  savesRefresh: string;
  savesInstallLocal: string;
  savesExportLocal: string;
  savesExportMySave: string;
  savesExporting: string;
  savesInstallFromPc: string;
  savesBackupReadyTitle: string;
  savesBackupReadyDesc: string;
  savesInstalledNoBackupTitle: string;
  savesInstalledNoBackupDesc: string;
  savesAutoBackupHint: string;
  savesLocalSelectTarget: string;
  savesLocalPickFile: string;
  savesExportSelectSource: string;
  savesExportSaveDialog: string;
  savesEmptyTitle: string;
  savesEmptyDesc: string;
  savesFooterNotice: string;
  savesInstalledBadge: string;
  savesPathDetectedBadge: string;
  savesInstallAction: string;
  savesPickFolderAndInstall: string;
  savesInstalling: string;
  savesRestoreAction: string;
  savesRestoring: string;
  savesOpenFolder: string;
  savesSourceLink: string;
  savesSteamCloudNote: string;
  savesBackupNote: string;
  savesInstalledLocalTitle: string;
  savesBackToGames: string;
  savesCountSingle: string;
  savesCountMany: string;
  savesBrowseAction: string;
  savesFilterChapters: string;
  savesAvailableTitle: string;
  savesDetectedPathLabel: string;
  savesSelectAccountFolder: string;
  savesChangeFolder: string;
  savesReboundBadge: string;
  savesRequiresVersionPrefix: string;
  toastSaveInstalled: string;
  toastSaveInstalledRebound: string;
  toastSaveRestored: string;
  toastSaveExported: string;
  rtx40MfgTitle: string;
  rtx40MfgSubtitle: string;
  rtx40StepsHeading: string;
  rtx40Step1Title: string;
  rtx40Step1Desc: string;
  rtx40Step2Title: string;
  rtx40Step2Desc: string;
  rtx40CompatToggle: string;
  rtx40CompatDesc: string;
  rtx40MfgProxyLabel: string;
  rtx40SummaryStatus: string;
  rtx40SummaryHotkey: string;
  rtx40SummaryVersion: string;
  toastMfgUnlockerInstalled: string;
  toastMfgUnlockerUninstalled: string;
  rtx50MfgCardTitle: string;
  rtx50MfgCardDesc: string;
  rtx50MfgProxyHint: string;
  rtx50MfgDefault: string;
  toastMfgDriverSaved: string;
  spoofArchModeLabel: string;
  spoofArchAuto: string;
  spoofArchForceOn: string;
  spoofArchForceOff: string;
  spoofArchValueLabel: string;
  spoofArchValueAuto: string;
  spoofArchValueAda: string;
  spoofArchValueBlackwell: string;
  summarySpoofArch: string;
  modsTitle: string;
  modsSubtitle: string;
  modsOpenNexusDirect: string;
  modsOpenNexusSearch: string;
  modsInstallFileAction: string;
  modsInstallingFile: string;
  modsPickFileTitle: string;
  modsDropHint: string;
  modsDropOverlayTitle: string;
  modsDropOverlaySub: string;
  modsStepsHeading: string;
  modsStep1Title: string;
  modsStep1Desc: string;
  modsStep2Title: string;
  modsStep2Desc: string;
  modsStep3Title: string;
  modsStep3Desc: string;
  modsPrereqsHeading: string;
  modsPrereqsReadyBadge: string;
  modsPrereqsMissingBadge: string;
  modsPrereqsAutoInstall: string;
  modsPrereqsInstalling: string;
  modsPrereqsDownloadOfficial: string;
  modsNoPrereqTitle: string;
  modsNoPrereqDesc: string;
  modsInstalledHeading: string;
  modsEmptyInstalled: string;
  modsFilesCount: string;
  modsRemoveAction: string;
  modsRemoving: string;
  modsSummaryEngine: string;
  modsSummaryDestination: string;
  modsSummaryInstalledCount: string;
  modsSafetyFooter: string;
  toastModInstalled: string;
  toastModRemoved: string;
  toastModPrereqInstalled: string;
  modsPageSubtitle: string;
  modsBackToGames: string;
  modsOpenGameAction: string;
  modsBrowseGameAction: string;
  modsFilterAll: string;
  modsFilterInstalled: string;
  modsSectionInstalled: string;
  modsSectionSupported: string;
  modsOnPcBadge: string;
  modsNotInstalledBannerTitle: string;
  modsNotInstalledBannerDesc: string;
  modsLocateGameFolderAction: string;
  modsSearchNoResultsTitle: string;
  modsSearchNoResultsHint: string;
  modsAutoInstallBadge: string;
  modsManualDropBadge: string;
  modsUnsupportedBadge: string;
  modsUnsupportedCardAction: string;
  modsUnsupportedTitle: string;
  modsUnsupportedBody: string;
  modsUnsupportedHint: string;
  modsUnsupportedDiscordAction: string;
  modsLaunchToolAction: string;
  modsSourceGitHubBadge: string;
  modsSourceNexusBadge: string;
  modsSourceOfficialBadge: string;
  modsSharedToolBadge: string;
  modsInspectHeading: string;
  modsInspectFormatLabel: string;
  modsInspectMissingDesc: string;
  modsInspectReadyToInstall: string;
  modsInspectInstallNow: string;
  modsInspectInstallAnyway: string;
  modsInspectCancel: string;
  modsInspectBlockedTitle: string;
  toastModToolLaunched: string;
  toastModEngineInstalled: string;
  sidebarSectionsLabel: string;
  navSettings: string;
  libraryPageSubtitle: string;
  filterStoreLabel: string;
  filterSortLabel: string;
  sortModifiedFirst: string;
  sortAlphabetical: string;
  launchShort: string;
  badgeArabicShort: string;
  stockReadyBadge: string;
  arabicTypeDirectZip: string;
  arabicTypeInstaller: string;
  arabicFilterOnPc: string;
  arabicFilterPatched: string;
  arabicFilterTranslatorLabel: string;
  arabicFilterTypeLabel: string;
  optiInt8Desc: string;
  optiInt8AutoShort: string;
  optiFgDesc: string;
  swapperAppliedBadge: string;
  openOptiScalerAction: string;
  settingsPageTitle: string;
  settingsPageSubtitle: string;
  settingsAutoSaved: string;
  settingsTabGeneral: string;
  settingsTabLibrary: string;
  settingsTabSystem: string;
  settingsTabStorage: string;
  settingsTabUpdates: string;
  settingsLangLabel: string;
  settingsLangDesc: string;
  settingsThemeLabel: string;
  settingsThemeDesc: string;
  settingsThemeCharcoal: string;
  settingsThemeOled: string;
  settingsAccentLabel: string;
  settingsAccentDesc: string;
  settingsAccentAuto: string;
  settingsDefaultSectionLabel: string;
  settingsDefaultSectionDesc: string;
  settingsCatalogNotifyLabel: string;
  settingsCatalogNotifyDesc: string;
  settingsLibraryHeading: string;
  settingsHideBlockedLabel: string;
  settingsHideBlockedDesc: string;
  customScanDirsTitle: string;
  noCustomScanDirs: string;
  removeFolderShort: string;
  settingsDiagGpu: string;
  settingsDiagHags: string;
  settingsSupported: string;
  settingsUpdateDriver: string;
  settingsDefenderMissing: string;
  settingsEnginesRowTitle: string;
  settingsSyncEnginesBtn: string;
  settingsStorageBackups: string;
  settingsStorageCache: string;
  settingsDataFolderTitle: string;
  settingsClearingCache: string;
  settingsClearCacheBtn: string;
  restoreAllGames: string;
  restoringAllGames: string;
  restoreAllConfirmDesc: string;
  cancel: string;
  confirm: string;
  settingsAppUpdateTitle: string;
  settingsAppUpToDate: string;
  settingsChangelogBtn: string;
  settingsOpenSourceTitle: string;
  settingsOpenSourceDesc: string;
  settingsSecurityLink: string;
  toastCacheCleared: string;
  toastSyncComplete: string;
}

export const dict: Record<Lang, Dictionary> = {
  ar: {
    appName: "EzzFrame",
    navLibrary: "توليد الإطارات",
    navArabic: "تعريب الألعاب",
    navSaves: "ملفات الحفظ",
    navMods: "المودات",
    backToLibrary: "العودة للمكتبة",
    tabFrameGen: "DLSS Frame Gen",
    tabOptiScaler: "FSR 4 / OptiScaler",
    tabDlssSwapper: "DLSS Swapper",
    systemReady: "جاهز",
    systemAttention: "راجع التعريف",
    driver: "التعريف",
    hagsOn: "HAGS مفعّل",
    hagsOff: "HAGS معطّل",
    hagsUnknown: "HAGS غير معروف",
    scanGames: "تحديث الألعاب",
    addGame: "إضافة لعبة",
    addFolder: "اختيار مجلد اللعبة",
    customFolders: "مجلدات المسح",
    addScanFolder: "إضافة مجلد",
    searchGames: "بحث عن لعبة",
    filterAll: "الكل",
    filterSafe: "المتاحة للتعديل",
    filterInstalled: "المفعّلة",
    emptyLibraryTitle: "لا توجد ألعاب بعد",
    emptyLibraryHint:
      "اضغط تحديث القائمة لاكتشاف ألعابك تلقائياً، أو اسحب مجلد أي لعبة وأفلته هنا.",
    dropOverlayTitle: "أفلت المجلد أو الملف هنا",
    dropOverlaySub: "مجلد لعبة لإضافتها، أو ملف ZIP لاستيراد حزمة",
    installedBadge: "مفعّل",
    installedExternalBadge: "مفعّل يدوياً",
    notInstalledBadge: "غير مفعّل",
    blockedBadge: "أونلاين • محمي",
    hybridBadge: "قصة فقط",
    upgradeAvailable: "يتوفر إصدار أحدث من حزمة Frame Gen",
    upgradeNow: "ترقية الآن",
    antiCheatBlockedTitle: "التعديل متوقف لحماية حسابك",
    antiCheatBlockedBody:
      "تستخدم هذه اللعبة نظام مكافحة غش للأونلاين. تعديل ملفات DLL فيها سواء لتوليد الإطارات أو لتبديل DLSS قد يؤدي إلى حظر دائم لحسابك، لذلك يمنع EzzFrame التعديل عليها تلقائياً.",
    antiCheatDetectedLabel: "الحماية المكتشفة",
    antiCheatSafeNote:
      "استخدم EzzFrame في ألعاب الطور الفردي فقط.",
    hybridWarningTitle: "تنبيه — طور القصة والأوفلاين فقط",
    hybridWarningBody:
      "هذه اللعبة تحتوي على نظام حماية للأونلاين. لا تدخل طور الأونلاين بعد إضافة خيارات DLSS أو توليد الإطارات أو المودات أو التعريب أو ملفات الحفظ، وأزل التعديلات أولاً قبل اللعب أونلاين لتجنب حظر حسابك.",
    hybridWarningShort:
      "تنبيه: هذه اللعبة فيها حماية أونلاين — استخدم التعريب أو الملفات في طور القصة فقط ولا تدخل الأونلاين قبل إزالتها.",
    checkUpdatesButton: "تحديثات",
    checkingUpdatesButton: "جاري الفحص...",
    updateAvailableButton: "تحديث",
    toastUpToDate: "التطبيق على أحدث إصدار",
    toastUpdateCheckFailed: "تعذّر الاتصال بـ GitHub للتحقق من التحديثات",
    toastUpdateAvailableFound: "يتوفر تحديث جديد للتطبيق",
    toastGamesRefreshed: "تم تحديث قائمة الألعاب",
    arabicSectionInstalled: "ألعابك المثبتة على الجهاز",
    arabicSectionCatalog: "باقي ألعاب التعريب",
    genAUpgradeNote:
      "إصدار DLSS-G في هذه اللعبة قديم، وسيتم ترقيته تلقائياً إلى 310.9.16 مع حفظ نسخة احتياطية لاستعادتها عند الإلغاء.",
    genAUpgradeToggle:
      "ترقية ملف DLSS-G تلقائياً مع حفظ نسخة احتياطية",
    vulkanWarning:
      "هذه اللعبة تعمل على Vulkan فقط؛ توليد الإطارات يدعم ألعاب DirectX 12 فقط.",
    legacyCleanupNotice:
      "توجد ملفات من إصدار قديم وسيتم تنظيفها تلقائياً عند التفعيل.",
    exeLabel: "ملف التشغيل",
    changeExe: "تغيير ملف التشغيل",
    openFolder: "فتح المجلد",
    launchGame: "تشغيل اللعبة",
    removeGame: "إزالة من القائمة",
    modeSectionTitle: "وضع التشغيل",
    presetRecommended: "متوازن (موصى به)",
    presetRecommendedDesc:
      "مضاعف 2X مع تحسين مطابق للأصلي (1) ونمط المعالجة السريع (C)",
    presetMaxPerf: "أقصى أداء",
    presetMaxPerfDesc: "أعلى معدل إطارات ممكن للألعاب الثقيلة",
    presetXess: "محرك XeSS البديل",
    presetXessDesc: "خيار بديل إذا لم يعجبك شكل DLSS",
    multiplierLabel: "مضاعف الإطارات",
    gameDefault: "تلقائي",
    summaryTitle: "ملخص الإعداد",
    summaryProxy: "ملف التوجيه",
    summaryPackage: "الحزمة النشطة",
    summaryApi: "واجهة الرسوم",
    advancedSectionToggle: "خيارات متقدمة وتشخيص",
    proxySectionTitle: "ملف التوجيه التلقائي",
    proxyReasons: {
      imported_utility: "تستورده اللعبة مباشرة دون أي تعارض",
      dynamic_utility_default: "الخيار القياسي الأكثر استقراراً",
      imported_render_path: "الخيار المتاح الوحيد بعد تجنّب التعارضات",
      fallback_render_path: "خيار احتياطي لتعارض الملفات الأخرى",
      none_available: "جميع الخيارات مستخدمة من تعديلات أخرى",
    },
    proxyImported: "مستورد باللعبة",
    proxyAvailable: "متاح",
    proxyActive: "نشط",
    proxyConflict: "مستخدم من",
    proxyVulkanSkip: "مستبعد لـ Vulkan",
    switchNextProxy: "تجربة الملف التالي",
    allowBackupForeign: "أخذ نسخة احتياطية واستبدال الملف المتعارض",
    dlssTierLabel: "مستوى التحسين",
    dlssTier0: "0 — أصلي بدون تسريع",
    dlssTier1: "1 — مطابق للأصلي",
    dlssTier2: "2 — سريع",
    dlssTier3: "3 — أسرع ما يمكن",
    presetLabel: "نمط المعالجة",
    presetA: "A — افتراضي",
    presetB: "B — فصل الواجهة",
    presetC: "C — خفيف وسريع",
    flowResLabel: "دقة التدفق البصري",
    srLabel: "تسريع DLSS Super Resolution",
    rrLabel: "تسريع Ray Reconstruction",
    packMissingSr: "غير متوفر في الحزمة الحالية",
    packMissingRr: "غير متوفر في الحزمة الحالية",
    debugHudLabel: "إظهار شريط الأداء داخل اللعبة (DebugHud)",
    toggleKeyLabel: "مفتاح المقارنة الفورية",
    logLevelLabel: "مستوى السجل",
    logLevel0: "إيقاف",
    logLevel1: "الأخطاء فقط",
    logLevel2: "معلومات التحقق",
    logLevel3: "تفصيلي كامل",
    installAction: "تفعيل الآن",
    applyConfigAction: "حفظ التغييرات",
    uninstallAction: "إلغاء التفعيل",
    checkLogAction: "فحص السجل",
    installing: "جاري التفعيل",
    saving: "جاري الحفظ",
    uninstalling: "جاري الإلغاء",
    swapperTitle: "تبديل إصدارات DLSS",
    swapperSubtitle:
      "اختر أحدث إصدار رسمي موقّع من NVIDIA لكل مكتبة موجودة داخل اللعبة مع حفظ نسخة احتياطية تلقائية.",
    swapperBenefitNote:
      "الفائدة: ترقية ملفات DLSS في الألعاب التي لم يحدّثها مطوّروها إلى إصدارات أحدث لتحسين وضوح الصورة وتقليل التشويش ورفع الأداء.",
    fgNativeRequirementTitle: "معلومة مهمة حول توليد الإطارات",
    fgNativeRequirementBody:
      "يعمل هذا القسم فقط على الألعاب التي تحتوي أصلاً على ميزة DLSS Frame Generation (ولا يضيفها للعبة لا تدعمها أساساً). وظيفته فتح الميزة المخصصة أصلاً لكروت RTX 4000 و 5000 لتعمل على الكروت الأقدم مثل RTX 3000 و RTX 2000.",
    fgNotFoundWarningTitle: "هذه اللعبة لا تحتوي على DLSS Frame Generation أصلياً",
    fgNotFoundWarningBody:
      "لم يتم العثور على ملف nvngx_dlssg.dll داخل مجلد اللعبة. توليد الإطارات هنا يفتح الميزة الموجودة مسبقاً في اللعبة لتعمل على كروت RTX 3000 و 2000، ولا يضيفها للألعاب التي لا تدعم Frame Generation أصلاً.",
    arabicUsageGuideTitle: "توجيه مهم قبل وبعد تثبيت التعريب",
    arabicUsageGuideBody:
      "اقرأ التعليمات والمتطلبات داخل برنامج التعريب (.exe) وملاحظات اللعبة بعناية؛ فبعض التعريبات تحتاج تشغيل اللعبة من مشغّل خاص داخل مجلد اللعبة. كما أن اللغة العربية لا تتفعّل تلقائياً دائماً، وأحياناً يلزم الدخول لقائمة اللغات داخل اللعبة وتبديل اللغة (مثل اليابانية أو لغة أخرى يحددها المترجم) لتظهر العربية.",
    sectionNewArabicTitle: "تعريبات جديدة أُضيفت مؤخراً",
    sectionNewSavesTitle: "تخزينات جديدة أُضيفت مؤخراً",
    sectionNewModsTitle: "ألعاب مودات جديدة أُضيفت مؤخراً",
    sectionNewSubtitle: "تمت إضافة هذه الألعاب إلى الكتالوج تلقائياً منذ آخر زيارة لك:",
    sectionNewDismiss: "حسناً",
    sectionNewArabicItemDetail: "تعريب جديد جاهز للتركيب",
    sectionNewModItemDetail: "دعم مودات جديد",
    announcementFallbackTitle: "رسالة من المطور",
    swapperRefreshList: "تحديث قائمة الإصدارات",
    swapperLoadingManifest: "جاري جلب أحدث قائمة إصدارات رسمية",
    swapperNoDllsFound:
      "لم يتم العثور على ملفات DLSS أو XeSS أو FSR قابلة للتبديل داخل مجلد هذه اللعبة.",
    swapperCurrentVer: "الإصدار الحالي",
    swapperOriginalVer: "الأصلي المحفوظ",
    swapperChooseVer: "اختر الإصدار الجديد",
    swapperApply: "تطبيق الإصدار",
    swapperSwapping: "جاري التحميل والتبديل",
    swapperRestore: "استعادة الأصلي",
    swapperRestoring: "جاري الاستعادة",
    swapperCached: "محمّل محلياً",
    swapperKindLabels: {
      dlss: "DLSS Super Resolution",
      dlssG: "DLSS Frame Generation",
      dlssD: "DLSS Ray Reconstruction",
      xess: "Intel XeSS",
      fsr31Dx12: "AMD FSR 3.1 (DX12)",
    },
    logDrawerTitle: "سجل التشغيل",
    refreshLog: "تحديث",
    close: "إغلاق",
    logVerdicts: {
      working: "التعديل يعمل بنجاح داخل اللعبة",
      proxyNotLoaded: "اللعبة لم تحمّل ملف التوجيه الحالي",
      blockedByEnvironment: "التشغيل متوقف بسبب إعداد في النظام",
      blockedByGameGenA: "إصدار DLSS-G في اللعبة قديم وغير مدعوم",
      configError: "خطأ في ملف الإعدادات",
      backendError: "تعذر تحميل المحرك الخلفي",
      crashDetected: "تم رصد تعطل في آخر جلسة",
      noLogYet: "لا يوجد سجل تشغيل بعد",
    },
    logIssueMessages: {
      hags_disabled: "ميزة HAGS معطلة في إعدادات العرض بويندوز.",
      gen_a: "ملف nvngx_dlssg.dll في اللعبة قديم ويحتاج ترقية.",
      config_invalid: "قيمة غير صالحة في dlssg_sm86.ini.",
      proxy_multiple: "يوجد أكثر من ملف توجيه في المجلد.",
      foreign_fg_mod: "يوجد تعديل توليد إطارات آخر يسبب تعارضاً.",
      driver_below_floor: "تعريف NVIDIA أقدم من الإصدار 580.",
      backend_unusable: "ملف sm86_backend.dll مفقود أو محظور.",
      crash: "حدث تعطل مسجل في آخر جلسة.",
    },
    logActiveProxy: "الملف النشط",
    logRuntimeRedirect: "توجيه DLSS",
    logBackendStatus: "المحرك الخلفي",
    logEvaluates: "الإطارات المعالجة",
    logNotFoundHint:
      "شغّل اللعبة مرة واحدة مع تفعيل Frame Generation ثم اضغط تحديث.",
    enableLevel2Hint: "تفعيل تسجيل التحقق",
    sourceLabels: {
      steam: "Steam",
      epic: "Epic",
      gog: "GOG",
      xbox: "Xbox",
      customFolder: "مجلد مخصص",
      manual: "يدوي",
    },
    toastInstalled: "تم تفعيل Frame Gen بنجاح",
    toastConfigSaved: "تم حفظ الإعدادات",
    toastUpgraded: "تمت ترقية الملفات",
    toastProxySwitched: "تم تبديل ملف التوجيه",
    toastUninstalled: "تم إلغاء التفعيل واستعادة النسخ الاحتياطية",
    toastPackageImported: "تم استيراد الحزمة",
    toastGameAdded: "تمت إضافة اللعبة",
    toastGameAddedBlocked: "اللعبة مضافة للعرض فقط — محمية ضد الغش",
    toastDllSwapped: "تم تحديث ملف DLSS بنجاح مع حفظ نسخة احتياطية",
    toastDllRestored: "تمت استعادة الملف الأصلي للعبة",
    engineSyncingHint: "جاري تجهيز أحدث إصدار من محرك Frame Gen تلقائياً...",
    toastEngineAutoUpdated: "تم تحديث محرك Frame Gen تلقائياً إلى الإصدار",
    toastEngineOfflineNeeded:
      "تعذر تحميل محرك Frame Gen — تأكد من الاتصال بالإنترنت أو جرّب تشغيل Cloudflare WARP إذا كان GitHub بطيئاً أو محجوباً.",
    dlStageConnecting: "جاري الاتصال بالسيرفر...",
    dlStageDownloading: "جاري التحميل...",
    dlStageRetrying: "انقطع الاتصال — جاري إعادة المحاولة",
    dlStageVerifying: "جاري التحقق من سلامة الملف...",
    dlStageExtracting: "جاري فك الضغط والتجهيز...",
    whatsNewTitle: "ما الجديد في التحديث",
    whatsNewSubtitle: "الإصدار",
    whatsNewDismiss: "متابعة",
    supportButton: "دعم المطور",
    discordButton: "ديسكورد",
    discordTooltip: "انضم لسيرفر الديسكورد للشكاوى والمشاكل وطلبات الألعاب",
    discordModalHeading: "لديك مشكلة أو شكوى أو اقتراح؟",
    discordModalDesc:
      "انضم إلى سيرفر الديسكورد للتبليغ عن أي مشكلة في التطبيق أو طلب دعم ألعاب جديدة.",
    discordModalAction: "انضم لسيرفر الديسكورد",
    supportTitle: "دعم التطوير",
    supportSubtitle:
      "تطبيق EzzFrame مجاني بالكامل. إذا أفادك التطبيق ورغبت في دعم التحديثات القادمة:",
    supportKofiAction: "ادعمني عبر Ko-fi",
    supportKofiHint: "يقبل PayPal والبطاقات البنكية",
    supportDirectTransfers: "أو عبر التحويل المباشر (بدون عمولة)",
    supportCopy: "نسخ",
    supportCopied: "تم النسخ",
    supportRedotNote: "تحويل داخلي فوري عبر RedotPay UID",
    supportBinanceNote: "تحويل داخلي عبر Binance UID",
    appUpdateAvailable: "يتوفر تحديث جديد لتطبيق EzzFrame",
    appUpdateNow: "تحديث الآن",
    appUpdating: "جاري تحميل التحديث...",
    hagsFixBanner:
      "ميزة تسريع الجدولة (HAGS) معطّلة في ويندوز — فعّلها لتعمل ميزة Frame Generation.",
    hagsFixButton: "فتح إعدادات الرسوميات",
    dlss4PresetTitle: "نموذج DLSS 4 (تعريف NVIDIA)",
    dlss4PresetSubtitle:
      "إجبار اللعبة على استخدام نموذج Transformer الجديد (Preset K) لأوضح صورة بدون برامج إضافية.",
    dlss4PresetDefault: "افتراضي اللعبة",
    dlss4PresetLatest: "الأحدث (موصى به)",
    dlss4PresetK: "Preset K (DLSS 4)",
    dlss4PresetJ: "Preset J",
    dlss4PresetE: "Preset E",
    toastDlssPresetSaved: "تم تطبيق إعداد نموذج DLSS 4 على ملف تعريف اللعبة",
    restoreAllAction: "استعادة كل الألعاب",
    restoreAllConfirm: "تأكيد استعادة الكل؟",
    restoringAll: "جاري الاستعادة...",
    toastRestoredAll: "تمت استعادة ملفات الألعاب الأصلية بنجاح",
    optiUpscalerTitle: "محرك رفع الدقة (Upscaler)",
    optiFsr4Title: "AMD FSR 4.1.2 (موصى به)",
    optiFsr4Desc: "أوضح صورة وأقل تشويش — يدعم RX 6000/7000/9000 رسمياً وRX 5000/GTX عبر INT8 Lite",
    optiFsr31Title: "AMD FSR 3.1 (أخف أداءً)",
    optiFsr31Desc: "خيار سريع وخفيف للألعاب الثقيلة أو الكروت الأقدم",
    optiXessTitle: "Intel XeSS 3",
    optiXessDesc: "محرك بديل متوازن يعمل على معظم الكروت",
    optiInt8Title: "وضع التوافق مع كرت الشاشة (INT8)",
    optiInt8Auto: "تلقائي (RX 6000 / 7000 / 9000)",
    optiInt8Lite: "FSR 4 Lite (RX 5000 / GTX)",
    optiInt8Full: "إجبار INT8 كامل",
    optiFgTitle: "توليد الإطارات (Frame Generation)",
    optiFgFsr: "FSR-FG (يعمل في أغلب الألعاب)",
    optiFgNukem: "Nukem FSR3 (عبر DLSS-FG)",
    optiFgOff: "إيقاف",
    optiSpoofLabel:
      "تفعيل محاكاة NVIDIA DXGI (Fakenvapi) لفتح خيارات DLSS على كروت GTX / AMD / Intel",
    optiWatermarkLabel: "إظهار علامة التحقق داخل اللعبة (تؤكد عمل FSR4-i8 / FSR4L-i8)",
    optiProxyLabel: "ملف التوجيه (Proxy DLL)",
    optiInstallAction: "تفعيل FSR / OptiScaler",
    optiInstalling: "جاري التحميل والتفعيل...",
    optiCredit: "يعمل بمحرك OptiScaler المجاني مفتوح المصدر — اضغط Insert داخل اللعبة لفتح القائمة",
    optiGpuNoteRdna4: "كرت RX 9000 يدعم FSR 4.1.2 (FP8) وتوليد الإطارات FSR-FG 4.0.2 بشكل أصلي.",
    optiGpuNoteRdna23: "كرتك يدعم FSR 4.1.2 (INT8) رسمياً عبر FFX 2.4 مع توليد الإطارات FSR-FG.",
    optiGpuNoteRdna1:
      "تم ضبط كرت RX 5000 تلقائياً على FSR 3.1 + توليد الإطارات FSR-FG مع محاكاة DXGI — ويمكنك أيضاً تجربة Intel XeSS أو FSR 4 Lite.",
    optiGpuNoteGtx16:
      "تم ضبط كرت GTX 16 تلقائياً على FSR 3.1 + توليد الإطارات FSR-FG وتفعيل محاكاة DXGI لفتح خيارات DLSS داخل الألعاب — ويمكنك أيضاً تجربة Intel XeSS أو FSR 4 Lite.",
    optiGpuNoteGtxLegacy:
      "تم ضبط كرت GTX تلقائياً على FSR 3.1 + توليد الإطارات FSR-FG وتفعيل محاكاة DXGI لفتح خيارات DLSS داخل الألعاب بثبات وأعلى أداء (لا يُنصح بـ FSR 4 على GTX 1000/900).",
    optiGpuNoteLegacy:
      "تم ضبط FSR 3.1 + توليد الإطارات FSR-FG تلقائياً لكرتك لأفضل أداء وثبات.",
    optiGpuNoteRtx: "يتيح تجربة AMD FSR 4.1.2 وXeSS وتوليد إطارات FSR-FG كبديل داخل هذه اللعبة.",
    optiFsr31RecTitle: "AMD FSR 3.1 (موصى به لكرتك)",
    optiFsr4ExperimentalTitle: "AMD FSR 4.1.2 (تجريبي — أثقل على الفريمات)",
    optiGtxGuideTitle: "طريقة التشغيل داخل اللعبة",
    optiGtxGuideSteps:
      "فعّل التعديل من هنا، ثم افتح إعدادات الرسوميات داخل اللعبة واختر DLSS أو FSR (سيتم تحويلها تلقائياً إلى FSR 3.1 وتوليد إطارات). اضغط Insert داخل اللعبة للتحكم في الإعدادات.",
    toastOptiInstalled: "تم تفعيل FSR 4 / OptiScaler بنجاح (اضغط Insert داخل اللعبة للقائمة)",
    toastOptiUninstalled: "تم إلغاء OptiScaler واستعادة الملفات الأصلية",
    arabicPageTitle: "تعريب الألعاب",
    arabicPageSubtitle: "اختر لعبة لتثبيت تعريبها مباشرة على جهازك",
    arabicSearchPlaceholder: "بحث",
    arabicRefresh: "تحديث القائمة",
    arabicInstallLocal: "تثبيت ملف محلي",
    arabicLocalSelectGame: "اختر مجلد اللعبة لتعريبها",
    arabicLocalPickPatch: "اختر ملف التعريب",
    arabicEmptyTitle: "لا توجد تعريبات متاحة حالياً",
    arabicEmptyDesc:
      "تظهر الألعاب المعرّبة هنا تلقائياً فور إضافتها إلى القائمة",
    arabicFooterNotice:
      "تتحدّث القائمة تلقائياً مع إضافة ألعاب جديدة دون الحاجة لتحديث التطبيق",
    arabicInstalledBadge: "معرّب",
    arabicDetectedOnPc: "مثبّتة على جهازك",
    arabicInstallAction: "تثبيت التعريب",
    arabicPickFolderAndInstall: "اختيار المجلد والتثبيت",
    arabicInstalling: "جاري التثبيت...",
    arabicRemoveAction: "إزالة التعريب",
    arabicRemoving: "جاري الإزالة...",
    arabicTranslatorPrefix: "التعريب:",
    arabicSourceLink: "المصدر",
    arabicInstalledLocalTitle: "تعريبات محلية",
    arabicRunInstallerAction: "تثبيت التعريب",
    arabicRunningInstaller: "جاري التجهيز...",
    arabicDefenderThreatTitle: "أوقف Windows Defender مثبّت هذا التعريب",
    arabicDefenderThreatDesc:
      "مثبّت التعريب الخارجي (.exe) غير موقّع رقمياً، لذلك قد يصنّفه Windows Defender أو SmartScreen كإنذار خاطئ (False Positive). يحترم EzzFrame قرار الحماية ولا يتجاوزه تلقائياً.",
    arabicDefenderUnavailableTitle: "تعذّر فحص المثبّت عبر Windows Defender",
    arabicDefenderUnavailableDesc:
      "يبدو أن خدمة Windows Defender غير نشطة على هذا الجهاز (غالباً بسبب وجود مضاد فيروسات آخر). لحمايتك، يرفض EzzFrame تشغيل أي مثبّت خارجي دون اجتياز الفحص.",
    arabicDefenderHint:
      "إذا كنت تثق بالمترجم، يمكنك فتح المصدر الرسمي للتحقق أو التحميل مباشرة، أو مراجعة التنبيه بنفسك من: أمن Windows ← الحماية من الفيروسات والتهديدات ← محفوظات الحماية.",
    arabicOpenOfficialSource: "فتح المصدر الرسمي",
    arabicInstallNotesTitle: "تم تثبيت التعريب بنجاح — ملاحظات التشغيل",
    toastArabicInstalled: "تم تثبيت التعريب بنجاح",
    toastArabicInstallerLaunched: "تم فتح مثبّت التعريب",
    toastArabicRemoved: "تمت إزالة التعريب واستعادة الملفات الأصلية",
    savesPageTitle: "ملفات الحفظ",
    savesPageSubtitle:
      "تخزينات جاهزة للتركيب مع حفظ نسخة احتياطية تلقائية لتخزينتك الأصلية",
    savesSearchPlaceholder: "بحث",
    savesRefresh: "تحديث القائمة",
    savesInstallLocal: "تركيب ملف محلي",
    savesExportLocal: "تصدير ملف حفظ",
    savesExportMySave: "حفظ ملف الحفظ الخاص بي",
    savesExporting: "جاري الحفظ",
    savesInstallFromPc: "تركيب من جهازي",
    savesBackupReadyTitle: "تخزينتك الأصلية محفوظة",
    savesBackupReadyDesc:
      "تم حفظ نسخة من تخزينتك قبل تركيب «{title}»، ويمكنك استعادتها لمكانها في أي وقت",
    savesInstalledNoBackupTitle: "ملف الحفظ مركّب حالياً",
    savesInstalledNoBackupDesc:
      "لم توجد تخزينة سابقة قبل تركيب «{title}»، ويمكنك إزالة الملفات المركّبة في أي وقت",
    savesAutoBackupHint:
      "تُحفظ نسخة احتياطية من تخزينتك الحالية تلقائياً قبل أي تركيب",
    savesLocalSelectTarget: "اختر مجلد الحفظ الخاص باللعبة",
    savesLocalPickFile: "اختر ملف الحفظ أو الأرشيف",
    savesExportSelectSource: "اختر مجلد الحفظ لتصديره كملف ZIP",
    savesExportSaveDialog: "اختر مكان حفظ النسخة الاحتياطية",
    savesEmptyTitle: "لا توجد ملفات حفظ متاحة حالياً",
    savesEmptyDesc:
      "تظهر تخزينات الألعاب هنا فور إضافتها للكتالوج، ويمكنك تركيب أو تصدير أي تخزينة محلية من الأعلى",
    savesFooterNotice:
      "يتم حفظ نسخة احتياطية من تخزينتك تلقائياً قبل أي تركيب مع إمكانية استعادتها في أي وقت",
    savesInstalledBadge: "مركّب",
    savesPathDetectedBadge: "المسار جاهز",
    savesInstallAction: "تركيب",
    savesPickFolderAndInstall: "اختيار المجلد والتركيب",
    savesInstalling: "جاري التركيب",
    savesRestoreAction: "استعادة التخزينة الأصلية",
    savesRestoring: "جاري الاستعادة",
    savesOpenFolder: "فتح مجلد الحفظ",
    savesSourceLink: "المصدر",
    savesSteamCloudNote:
      "قد يعيد Steam Cloud استبدال التخزينة — يُفضّل إيقافه مؤقتاً قبل تشغيل اللعبة",
    savesBackupNote: "نسخة احتياطية محفوظة",
    savesInstalledLocalTitle: "ملفات حفظ محلية مركّبة",
    savesBackToGames: "العودة لقائمة الألعاب",
    savesCountSingle: "تخزينة واحدة",
    savesCountMany: "تخزينات",
    savesBrowseAction: "عرض التخزينات",
    savesFilterChapters: "بحث في الفصول",
    savesAvailableTitle: "التخزينات والفصول",
    savesDetectedPathLabel: "مسار الحفظ",
    savesSelectAccountFolder: "تم اكتشاف أكثر من حساب — اختر مجلدك:",
    savesChangeFolder: "تغيير المجلد",
    savesReboundBadge: "تم ربط التخزينة بحسابك تلقائياً",
    savesRequiresVersionPrefix: "إصدار اللعبة:",
    toastSaveInstalled: "تم تركيب ملف الحفظ وحفظ نسخة احتياطية",
    toastSaveInstalledRebound:
      "تم تركيب ملف الحفظ وربطه بحسابك تلقائياً (SteamID + MD5)",
    toastSaveRestored: "تمت استعادة تخزينتك الأصلية",
    toastSaveExported: "تم حفظ النسخة الاحتياطية بنجاح",
    rtx40MfgTitle: "مضاعفة الإطارات لكروت RTX 4000",
    rtx40MfgSubtitle:
      "يفتح خيارات 3X و 4X حتى 6X في ألعاب DLSS Frame Generation بدل الاقتصار على 2X",
    rtx40StepsHeading: "طريقة الاستخدام",
    rtx40Step1Title: "فعّل الإضافة من الزر الجانبي",
    rtx40Step1Desc:
      "يُضاف ملف واحد إلى مجلد اللعبة ويمكن إزالته في أي وقت دون تعديل ملفات اللعبة الأصلية",
    rtx40Step2Title: "شغّل اللعبة وفعّل Frame Generation",
    rtx40Step2Desc:
      "من إعدادات الرسوميات داخل اللعبة، حتى لو أظهرت اللعبة خيار 2X فقط",
    rtx40CompatToggle: "في حال لم تفتح قائمة Backspace داخل اللعبة",
    rtx40CompatDesc:
      "بعض الألعاب لا تحمّل version.dll تلقائياً. جرّب winmm.dll أو dxgi.dll ثم احفظ التغيير",
    rtx40MfgProxyLabel: "ملف التحميل",
    rtx40SummaryStatus: "الحالة",
    rtx40SummaryHotkey: "قائمة التحكم",
    rtx40SummaryVersion: "الإصدار",
    toastMfgUnlockerInstalled: "تم التفعيل — اضغط Backspace داخل اللعبة لفتح القائمة",
    toastMfgUnlockerUninstalled: "تم إلغاء التفعيل واستعادة ملفات اللعبة",
    rtx50MfgCardTitle: "مضاعفة الإطارات عبر تعريف NVIDIA",
    rtx50MfgCardDesc:
      "يفرض 2X أو 3X أو 4X مباشرة من التعريف بالهاردوير دون إضافة أي ملفات لمجلد اللعبة",
    rtx50MfgProxyHint:
      "الإعدادات بالأسفل اختيارية على RTX 5000 وتُستخدم فقط لفتح 5X أو 6X",
    rtx50MfgDefault: "افتراضي اللعبة",
    toastMfgDriverSaved: "تم تطبيق مضاعف الإطارات الرسمي في تعريف NVIDIA",
    spoofArchModeLabel: "تزييف معمارية الكرت للعبة",
    spoofArchAuto: "تلقائي (Auto)",
    spoofArchForceOn: "مفعّل دائماً (1)",
    spoofArchForceOff: "معطّل (0)",
    spoofArchValueLabel: "المعمارية المبلّغ عنها",
    spoofArchValueAuto: "تلقائي (Auto)",
    spoofArchValueAda: "Ada (RTX 4000)",
    spoofArchValueBlackwell: "Blackwell (RTX 5000)",
    summarySpoofArch: "معمارية التزييف",
    modsTitle: "إدارة مودات اللعبة",
    modsSubtitle:
      "حمّل المود الذي يعجبك من Nexus Mods ثم اختر الملف أو اسحبه هنا، وسيتولى EzzFrame وضعه في المسار الصحيح مع نسخة احتياطية وإزالة آمنة.",
    modsOpenNexusDirect: "فتح مودات اللعبة في Nexus Mods",
    modsOpenNexusSearch: "البحث عن اللعبة في Nexus Mods",
    modsInstallFileAction: "اختيار ملف مود وتثبيته",
    modsInstallingFile: "جاري تحليل وتثبيت المود...",
    modsPickFileTitle: "اختر ملف المود (.zip / .7z / .rar / .pak / .asi)",
    modsDropHint: "أو اسحب ملف المود وأفلته في أي مكان بهذه الصفحة",
    modsDropOverlayTitle: "أفلت ملف المود هنا لتثبيته",
    modsDropOverlaySub: "سيتم فحص الأرشيف ووضعه تلقائياً داخل مجلد اللعبة مع نسخة احتياطية",
    modsStepsHeading: "كيف تركّب مود بخطوات بسيطة",
    modsStep1Title: "افتح Nexus Mods وحمّل المود",
    modsStep1Desc:
      "اضغط زر Nexus Mods الجانبي للوصول لمودات هذه اللعبة، ثم حمّل المود (Manual Download) كملف مضغوط .zip أو .7z أو .rar.",
    modsStep2Title: "جهّز المتطلبات الأساسية (إن وجدت)",
    modsStep2Desc:
      "إذا كانت اللعبة تحتاج مشغّل مودات، ستجده بالأسفل بحالة واضحة — الأدوات المفتوحة المصدر تُثبّت هنا بضغطة زر، والباقي تحمّله من الرابط الرسمي وتسحبه هنا.",
    modsStep3Title: "اختر ملف المود أو اسحبه هنا",
    modsStep3Desc:
      "يضع EzzFrame كل ملف في مكانه الصحيح تلقائياً، ويحفظ نسخة احتياطية من أي ملف مستبدَل لتتمكن من الحذف بأمان في أي وقت.",
    modsPrereqsHeading: "الأدوات الأساسية لتشغيل المودات",
    modsPrereqsReadyBadge: "جاهز",
    modsPrereqsMissingBadge: "مطلوب",
    modsPrereqsAutoInstall: "تثبيت تلقائي",
    modsPrereqsInstalling: "جاري التحميل والتثبيت...",
    modsPrereqsDownloadOfficial: "تحميل من الموقع الرسمي",
    modsNoPrereqTitle: "لا تحتاج Mod Engine أو أداة إضافية",
    modsNoPrereqDesc:
      "هذه اللعبة تقبل المودات مباشرة — بس حمّل ملف المود واسحبه هنا وراح يركّبه التطبيق في مكانه.",
    modsInstalledHeading: "المودات المثبّتة عبر EzzFrame",
    modsEmptyInstalled:
      "لم تُثبّت أي مودات لهذه اللعبة بعد. حمّل موداً من Nexus Mods ثم اختر الملف أو اسحبه هنا.",
    modsFilesCount: "ملفات",
    modsRemoveAction: "إزالة",
    modsRemoving: "جاري الإزالة...",
    modsSummaryEngine: "المحرك / النمط",
    modsSummaryDestination: "مسار التثبيت",
    modsSummaryInstalledCount: "المودات المثبّتة",
    modsSafetyFooter:
      "يمنع EzzFrame تشغيل ملفات .exe أو .bat داخل المودات تلقائياً ويحفظ نسخة احتياطية لكل ملف يتم استبداله.",
    toastModInstalled: "تم تثبيت المود في المسار الصحيح بنجاح",
    toastModRemoved: "تمت إزالة المود واستعادة الملفات الأصلية",
    toastModPrereqInstalled: "تم تحميل وتثبيت الأداة الأساسية بنجاح",
    modsPageSubtitle:
      "تصفّح جميع الألعاب المدعومة للمودات أو اختر لعبة مثبتة على جهازك لفتح Nexus Mods وتثبيت المودات والمتطلبات تلقائياً بأمان",
    modsBackToGames: "العودة لقائمة الألعاب",
    modsOpenGameAction: "إدارة المودات",
    modsBrowseGameAction: "عرض التفاصيل",
    modsFilterAll: "كل الألعاب المدعومة",
    modsFilterInstalled: "المثبتة على جهازك",
    modsSectionInstalled: "ألعابك المثبتة على الجهاز",
    modsSectionSupported: "الألعاب المدعومة للمودات",
    modsOnPcBadge: "على جهازك",
    modsNotInstalledBannerTitle: "هذه اللعبة غير مرصودة على جهازك حالياً",
    modsNotInstalledBannerDesc:
      "يمكنك تصفح موداتها على Nexus Mods والاطلاع على الأدوات المطلوبة الآن، وإذا كانت اللعبة مثبّتة لديك حدد مجلدها لبدء تثبيت المودات مباشرة.",
    modsLocateGameFolderAction: "تحديد مجلد اللعبة لتثبيت المودات",
    modsSearchNoResultsTitle: "لا توجد ألعاب مطابقة للبحث",
    modsSearchNoResultsHint:
      "جرّب البحث باسم مختلف، أو اضغط «إضافة لعبة» لإضافة أي لعبة أخرى من جهازك.",
    modsAutoInstallBadge: "تثبيت تلقائي بضغطة زر",
    modsManualDropBadge: "تحميل رسمي وسحب للتطبيق",
    modsUnsupportedBadge: "غير متوفرة حالياً",
    modsUnsupportedCardAction: "قريباً",
    modsUnsupportedTitle: "هذه اللعبة غير متوفرة حالياً في قسم المودات",
    modsUnsupportedBody:
      "هذه اللعبة مثبّتة على جهازك لكنها غير مضافة حالياً ضمن قائمة الألعاب المدعومة للمودات. نعمل على إضافة دعم المزيد من الألعاب في التحديثات القادمة.",
    modsUnsupportedHint:
      "إذا كنت ترغب بطلب دعم هذه اللعبة في المودات أو لديك أي ملاحظة، تواصل معنا عبر سيرفر الديسكورد.",
    modsUnsupportedDiscordAction: "طلب الدعم عبر ديسكورد",
    modsLaunchToolAction: "تشغيل الأداة",
    modsSourceGitHubBadge: "GitHub • تلقائي",
    modsSourceNexusBadge: "Nexus Mods • يدوي",
    modsSourceOfficialBadge: "الموقع الرسمي • يدوي",
    modsSharedToolBadge: "مشترك لجميع الألعاب المدعومة",
    modsInspectHeading: "فحص متطلبات المود المختار",
    modsInspectFormatLabel: "صيغة المود المرصودة",
    modsInspectMissingDesc:
      "هذا المود يحتاج الأداة التالية لتعمل بشكل صحيح (يمكنك تثبيتها هنا أو تحميلها من الرابط الرسمي وسحبها للتطبيق):",
    modsInspectReadyToInstall:
      "جميع متطلبات هذا المود أصبحت جاهزة الآن — يمكنك تثبيته بضغطة زر.",
    modsInspectInstallNow: "تثبيت المود الآن",
    modsInspectInstallAnyway: "تثبيت على أي حال",
    modsInspectCancel: "إلغاء",
    modsInspectBlockedTitle: "لا يمكن تثبيت هذا الملف مباشرة",
    toastModToolLaunched: "تم تشغيل أداة المودات",
    toastModEngineInstalled: "تم التعرف على أداة المودات وتثبيتها بنجاح",
    arabicDropOverlayTitle: "أفلت ملف التعريب هنا لتثبيته",
    arabicDropOverlaySub: "اختر مجلد اللعبة بعد الإفلات لتثبيت التعريب (.zip / .7z / .pak) مع نسخة احتياطية",
    savesDropOverlayTitle: "أفلت ملف الحفظ هنا لتثبيته",
    savesDropOverlaySub: "اختر مجلد التخزين بعد الإفلات لاستيراد ملف الحفظ مع نسخة احتياطية تلقائية",
    modsGridDropOverlayTitle: "أفلت مجلد اللعبة لإضافتها إلى قسم المودات",
    modsGridDropOverlaySub: "لتثبيت ملف مود، افتح صفحة اللعبة أولاً ثم اسحب المود بداخلها",
    toastDropSelectModGameFirst:
      "افتح صفحة اللعبة المطلوبة داخل قسم المودات أولاً، ثم اسحب ملف المود لتثبيته.",
    toastDropModGameUnsupported:
      "هذه اللعبة غير مدعومة حالياً لتثبيت المودات المباشر عبر السحب والإفلات.",
    toastDropNotEngineZip:
      "هذا الملف ليس حزمة محرك dlssg_for_sm86 — لتثبيت مود أو تعريب أو تخزينة، افتح القسم المخصص من الشريط العلوي.",
    toastDropArabicUnsupportedExt:
      "لتثبيت تعريب محلي اسحب ملف أرشيف (.zip أو .7z أو .pak). المثبّتات التنفيذية (.exe) تُشغَّل من كتالوج التعريبات الموثّق.",
    sidebarSectionsLabel: "الأقسام",
    navSettings: "الإعدادات",
    libraryPageSubtitle:
      "تفعيل توليد الإطارات و OptiScaler وترقية ملفات DLSS لألعابك المثبّتة",
    filterStoreLabel: "المتجر",
    filterSortLabel: "الترتيب",
    sortModifiedFirst: "المعدّلة أولاً",
    sortAlphabetical: "أبجدي",
    launchShort: "تشغيل",
    badgeArabicShort: "معرّب",
    stockReadyBadge: "أصلي",
    arabicTypeDirectZip: "ملف ZIP مباشر",
    arabicTypeInstaller: "مثبّت تلقائي",
    arabicFilterOnPc: "مثبّتة على جهازي",
    arabicFilterPatched: "تم تعريبها",
    arabicFilterTranslatorLabel: "المترجم",
    arabicFilterTypeLabel: "النوع",
    optiInt8Desc: "يُحدّد تلقائياً حسب معمارية كرت الشاشة لأفضل استقرار وجودة",
    optiInt8AutoShort: "تلقائي",
    optiFgDesc: "اختر محرك توليد الإطارات المدمج مع OptiScaler داخل اللعبة",
    swapperAppliedBadge: "مطبّق",
    openOptiScalerAction: "فتح FSR / OptiScaler",
    settingsPageTitle: "الإعدادات",
    settingsPageSubtitle: "تخصيص المظهر العام، مجلدات المسح، النظام، والتخزين",
    settingsAutoSaved: "تُحفظ تلقائياً",
    settingsTabGeneral: "المظهر العام",
    settingsTabLibrary: "المكتبة والمسح",
    settingsTabSystem: "النظام والمحركات",
    settingsTabStorage: "التخزين والنسخ",
    settingsTabUpdates: "التحديثات وحول",
    settingsLangLabel: "لغة الواجهة",
    settingsLangDesc: "التبديل الفوري بين العربية والإنجليزية مع ضبط اتجاه النصوص",
    settingsThemeLabel: "درجة السواد",
    settingsThemeDesc: "اختر درجة الخلفية الأنسب لشاشتك",
    settingsThemeCharcoal: "داكن متوازن",
    settingsThemeOled: "أسود OLED",
    settingsAccentLabel: "اللون التمييزي",
    settingsAccentDesc: "يُستخدم لمؤشر القسم النشط والمفاتيح المفعّلة",
    settingsAccentAuto: "تلقائي",
    settingsDefaultSectionLabel: "القسم الافتراضي عند التشغيل",
    settingsDefaultSectionDesc: "القسم الذي يُفتح تلقائياً عند تشغيل EzzFrame",
    settingsCatalogNotifyLabel: "تنبيهات إضافات الكتالوج الجديدة",
    settingsCatalogNotifyDesc:
      "عرض قائمة مختصرة عند إضافة تعريبات أو تخزينات أو مودات جديدة",
    settingsLibraryHeading: "المكتبة ومجلدات المسح",
    settingsHideBlockedLabel: "إخفاء ألعاب الأونلاين المحمية",
    settingsHideBlockedDesc:
      "إخفاء الألعاب المحظورة بمكافحة الغش من شاشة المكتبة لتقليل الازدحام",
    customScanDirsTitle: "مجلدات المسح المخصصة",
    noCustomScanDirs:
      "لم تتم إضافة مجلدات مخصصة بعد. يمكنك إضافة أي قرص أو مجلد ألعاب من الأعلى.",
    removeFolderShort: "إزالة",
    settingsDiagGpu: "كرت الشاشة",
    settingsDiagHags: "تسريع الجدولة",
    settingsSupported: "مدعوم",
    settingsUpdateDriver: "يحتاج تحديث",
    settingsDefenderMissing: "غير نشط",
    settingsEnginesRowTitle: "حزم المحركات والكتالوجات",
    settingsSyncEnginesBtn: "مزامنة الكل الآن",
    settingsStorageBackups: "النسخ الاحتياطية للألعاب",
    settingsStorageCache: "ملفات الكاش المؤقتة",
    settingsDataFolderTitle: "مجلد بيانات التطبيق",
    settingsClearingCache: "جاري التنظيف...",
    settingsClearCacheBtn: "تنظيف الكاش المؤقت",
    restoreAllGames: "استعادة جميع الألعاب للأصلي",
    restoringAllGames: "جاري الاستعادة...",
    restoreAllConfirmDesc:
      "إزالة جميع ملفات التوليد و OptiScaler وإرجاع ملفات DLSS الأصلية المحفوظة",
    cancel: "إلغاء",
    confirm: "تأكيد الاستعادة",
    settingsAppUpdateTitle: "إصدار التطبيق والتحديث التلقائي",
    settingsAppUpToDate: "تستخدم أحدث إصدار متاح من EzzFrame",
    settingsChangelogBtn: "سجل التغييرات",
    settingsOpenSourceTitle: "مشروع مجاني ومفتوح المصدر",
    settingsOpenSourceDesc:
      "جميع الإصدارات تُبنى وتُوثّق تلقائياً عبر GitHub Actions ببصمات SHA-256",
    settingsSecurityLink: "سياسة الأمان",
    toastCacheCleared: "تم تنظيف ملفات الكاش المؤقتة مع الحفاظ على جميع النسخ الاحتياطية",
    toastSyncComplete: "تمت مزامنة المحركات والكتالوجات بنجاح",
  },
  en: {
    appName: "EzzFrame",
    navLibrary: "Frame Generation",
    navArabic: "Arabic Patches",
    navSaves: "Save Files",
    navMods: "Mods",
    backToLibrary: "Back to library",
    tabFrameGen: "DLSS Frame Gen",
    tabOptiScaler: "FSR 4 / OptiScaler",
    tabDlssSwapper: "DLSS Swapper",
    systemReady: "Ready",
    systemAttention: "Check driver",
    driver: "Driver",
    hagsOn: "HAGS On",
    hagsOff: "HAGS Off",
    hagsUnknown: "HAGS Unknown",
    scanGames: "Refresh games",
    addGame: "Add game",
    addFolder: "Choose game folder",
    customFolders: "Scan folders",
    addScanFolder: "Add folder",
    searchGames: "Search games",
    filterAll: "All",
    filterSafe: "Safe only",
    filterInstalled: "Enabled",
    emptyLibraryTitle: "No games found",
    emptyLibraryHint:
      "Refresh to scan installed stores automatically, or drop any game folder here.",
    dropOverlayTitle: "Drop folder or archive here",
    dropOverlaySub: "Game folder to add a title, or ZIP to import a package",
    installedBadge: "Enabled",
    installedExternalBadge: "Manual install",
    notInstalledBadge: "Off",
    blockedBadge: "Online • Protected",
    hybridBadge: "Story Only",
    upgradeAvailable: "Newer Frame Gen package available",
    upgradeNow: "Upgrade",
    antiCheatBlockedTitle: "Disabled to protect your account",
    antiCheatBlockedBody:
      "This title uses online anti-cheat protection. Modifying DLL files for Frame Generation or DLSS swapping can trigger permanent bans, so EzzFrame locks this game automatically.",
    antiCheatDetectedLabel: "Detected protection",
    antiCheatSafeNote: "Use EzzFrame only in single-player titles.",
    hybridWarningTitle: "Story / Offline Mode Only",
    hybridWarningBody:
      "This game includes online anti-cheat protection. Do not enter Online mode after applying DLSS/Frame Gen, mods, Arabic patches, or save files — restore the original files first to avoid an account ban.",
    hybridWarningShort:
      "Notice: This game uses online anti-cheat — use in Story/Offline mode only and remove before going online.",
    checkUpdatesButton: "Updates",
    checkingUpdatesButton: "Checking...",
    updateAvailableButton: "Update",
    toastUpToDate: "You are on the latest version",
    toastUpdateCheckFailed: "Could not reach GitHub to check for updates",
    toastUpdateAvailableFound: "A new app update is available",
    toastGamesRefreshed: "Game library refreshed",
    arabicSectionInstalled: "Installed on your PC",
    arabicSectionCatalog: "Other Arabic patches",
    genAUpgradeNote:
      "This game ships a legacy DLSS-G file. It will be upgraded automatically to official NVIDIA 310.9.16 with a backup.",
    genAUpgradeToggle: "Upgrade DLSS-G automatically (backed up on disk)",
    vulkanWarning: "Vulkan-only title. Frame Generation supports DirectX 12 only.",
    legacyCleanupNotice: "Legacy 0.3.x files will be cleaned automatically.",
    exeLabel: "Executable",
    changeExe: "Change EXE",
    openFolder: "Open folder",
    launchGame: "Launch game",
    removeGame: "Remove",
    modeSectionTitle: "Performance mode",
    presetRecommended: "Balanced (Recommended)",
    presetRecommendedDesc:
      "2X multiplier with bit-exact tier (1) and fast render preset (C)",
    presetMaxPerf: "Max Performance",
    presetMaxPerfDesc: "Highest framerate for demanding games",
    presetXess: "XeSS-FG Alternative",
    presetXessDesc: "Alternative engine if DLSS doesn't fit this title",
    multiplierLabel: "Frame multiplier",
    gameDefault: "Auto",
    summaryTitle: "Summary",
    summaryProxy: "Proxy DLL",
    summaryPackage: "Active package",
    summaryApi: "Graphics API",
    advancedSectionToggle: "Advanced settings & diagnostics",
    proxySectionTitle: "Auto-selected proxy DLL",
    proxyReasons: {
      imported_utility: "Imported directly with zero folder conflicts",
      dynamic_utility_default: "Safest standard proxy outside the render path",
      imported_render_path: "Only conflict-free render-path proxy available",
      fallback_render_path: "Fallback because utility slots have conflicts",
      none_available: "All proxy slots conflict with existing mods",
    },
    proxyImported: "Imported",
    proxyAvailable: "Available",
    proxyActive: "Active",
    proxyConflict: "Used by",
    proxyVulkanSkip: "Skipped (Vulkan)",
    switchNextProxy: "Try next proxy",
    allowBackupForeign: "Back up and replace conflicting DLL",
    dlssTierLabel: "Optimization tier",
    dlssTier0: "0 — Stock",
    dlssTier1: "1 — Bit-exact",
    dlssTier2: "2 — Fast",
    dlssTier3: "3 — Fastest",
    presetLabel: "Render preset",
    presetA: "A — Default",
    presetB: "B — UI recomposition",
    presetC: "C — FG Lite",
    flowResLabel: "Optical flow",
    srLabel: "DLSS Super Resolution",
    rrLabel: "Ray Reconstruction",
    packMissingSr: "Not in active package",
    packMissingRr: "Not in active package",
    debugHudLabel: "Show in-game Debug HUD",
    toggleKeyLabel: "FP16 A/B toggle key",
    logLevelLabel: "Log level",
    logLevel0: "Off",
    logLevel1: "Errors only",
    logLevel2: "Info (verify load)",
    logLevel3: "Verbose",
    installAction: "Enable now",
    applyConfigAction: "Save changes",
    uninstallAction: "Disable & remove",
    checkLogAction: "Check log",
    installing: "Enabling",
    saving: "Saving",
    uninstalling: "Removing",
    swapperTitle: "DLSS Swapper",
    swapperSubtitle:
      "Upgrade any detected upscaler DLL in this game to an official signed version with automatic backup.",
    swapperBenefitNote:
      "Why use it: Upgrades outdated DLSS files in games whose developers stopped updating them, improving image sharpness, clarity, and performance.",
    fgNativeRequirementTitle: "How Frame Generation works here",
    fgNativeRequirementBody:
      "This feature only works in games that already include native DLSS Frame Generation (it cannot add Frame Gen to games without built-in support). It unlocks the game's built-in RTX 4000 / 5000 Frame Generation so it runs on older GPUs such as RTX 3000 and RTX 2000.",
    fgNotFoundWarningTitle: "No native DLSS Frame Generation detected in this game",
    fgNotFoundWarningBody:
      "nvngx_dlssg.dll was not found in this game folder. Frame Generation here unlocks a game's built-in Frame Gen for RTX 3000 / 2000 GPUs and cannot add it to titles that do not natively support it.",
    arabicUsageGuideTitle: "Important note before & after installing Arabic patches",
    arabicUsageGuideBody:
      "Read the requirements and notes shown inside the translation .exe installer carefully — some patches require launching the game from a dedicated launcher placed in the game folder. Arabic also does not always activate automatically; you may need to open the in-game language settings and switch to another language (such as Japanese or whatever the translator specifies) for Arabic to appear.",
    sectionNewArabicTitle: "New Arabic patches added",
    sectionNewSavesTitle: "New save files added",
    sectionNewModsTitle: "New mod-supported games added",
    sectionNewSubtitle: "Added automatically to the catalog since your last visit:",
    sectionNewDismiss: "Got it",
    sectionNewArabicItemDetail: "New Arabic translation ready to install",
    sectionNewModItemDetail: "New mod support profile",
    announcementFallbackTitle: "Message from the developer",
    swapperRefreshList: "Refresh catalog",
    swapperLoadingManifest: "Loading official version catalog",
    swapperNoDllsFound:
      "No swappable DLSS, XeSS, or FSR DLL files were found in this game folder.",
    swapperCurrentVer: "Installed",
    swapperOriginalVer: "Backup",
    swapperChooseVer: "Choose version",
    swapperApply: "Swap DLL",
    swapperSwapping: "Downloading & swapping",
    swapperRestore: "Restore original",
    swapperRestoring: "Restoring",
    swapperCached: "Cached",
    swapperKindLabels: {
      dlss: "DLSS Super Resolution",
      dlssG: "DLSS Frame Generation",
      dlssD: "DLSS Ray Reconstruction",
      xess: "Intel XeSS",
      fsr31Dx12: "AMD FSR 3.1 (DX12)",
    },
    logDrawerTitle: "Runtime log",
    refreshLog: "Refresh",
    close: "Close",
    logVerdicts: {
      working: "Active and working",
      proxyNotLoaded: "Game did not load the proxy",
      blockedByEnvironment: "Blocked by system setting",
      blockedByGameGenA: "Legacy Gen-A DLSS-G refused",
      configError: "Invalid INI configuration",
      backendError: "Backend load failed",
      crashDetected: "Crash logged in last run",
      noLogYet: "No log yet",
    },
    logIssueMessages: {
      hags_disabled: "Hardware-Accelerated GPU Scheduling (HAGS) is off.",
      gen_a: "Legacy nvngx_dlssg.dll needs upgrade to 310.x.",
      config_invalid: "Invalid value in dlssg_sm86.ini.",
      proxy_multiple: "Multiple proxy DLLs found.",
      foreign_fg_mod: "Conflicting frame generation mod loaded.",
      driver_below_floor: "NVIDIA driver is older than R580.",
      backend_unusable: "sm86_backend.dll missing or blocked.",
      crash: "Crash recorded in last session.",
    },
    logActiveProxy: "Active proxy",
    logRuntimeRedirect: "DLSS redirect",
    logBackendStatus: "Backend",
    logEvaluates: "Evaluates",
    logNotFoundHint:
      "Launch the game once with Frame Generation enabled, then refresh.",
    enableLevel2Hint: "Enable diagnostic logging",
    sourceLabels: {
      steam: "Steam",
      epic: "Epic",
      gog: "GOG",
      xbox: "Xbox",
      customFolder: "Folder",
      manual: "Manual",
    },
    toastInstalled: "Frame Gen enabled",
    toastConfigSaved: "Settings saved",
    toastUpgraded: "Files upgraded",
    toastProxySwitched: "Proxy switched",
    toastUninstalled: "Removed and backups restored",
    toastPackageImported: "Package imported",
    toastGameAdded: "Game added",
    toastGameAddedBlocked: "Added read-only — protected by Anti-Cheat",
    toastDllSwapped: "DLL upgraded with backup saved",
    toastDllRestored: "Original DLL restored",
    engineSyncingHint: "Fetching latest Frame Gen engine automatically...",
    toastEngineAutoUpdated: "Frame Gen engine updated automatically to",
    toastEngineOfflineNeeded:
      "Could not download Frame Gen engine — check your internet connection or try Cloudflare WARP if GitHub is throttled.",
    dlStageConnecting: "Connecting to server...",
    dlStageDownloading: "Downloading...",
    dlStageRetrying: "Connection interrupted — retrying",
    dlStageVerifying: "Verifying file integrity...",
    dlStageExtracting: "Extracting files...",
    whatsNewTitle: "What's New",
    whatsNewSubtitle: "Version",
    whatsNewDismiss: "Continue",
    supportButton: "Support Developer",
    discordButton: "Discord",
    discordTooltip: "Join our Discord server for support, bug reports & game requests",
    discordModalHeading: "Have an issue, bug report, or request?",
    discordModalDesc:
      "Join our Discord server to report bugs, ask for help, or request mod support for new games.",
    discordModalAction: "Join Discord Server",
    supportTitle: "Support Development",
    supportSubtitle:
      "EzzFrame is completely free. If it saved you time or boosted your FPS, you can support ongoing updates:",
    supportKofiAction: "Buy me a coffee on Ko-fi",
    supportKofiHint: "Supports PayPal & bank cards",
    supportDirectTransfers: "Or direct transfers (zero platform fee)",
    supportCopy: "Copy",
    supportCopied: "Copied",
    supportRedotNote: "Instant internal transfer via RedotPay UID",
    supportBinanceNote: "Internal transfer via Binance UID",
    appUpdateAvailable: "A new EzzFrame update is available",
    appUpdateNow: "Update now",
    appUpdating: "Downloading update...",
    hagsFixBanner:
      "Hardware-Accelerated GPU Scheduling (HAGS) is turned off in Windows — required for Frame Generation.",
    hagsFixButton: "Open Graphics Settings",
    dlss4PresetTitle: "DLSS 4 Model Preset (NVIDIA Driver)",
    dlss4PresetSubtitle:
      "Force NVIDIA's latest Transformer model (Preset K) for sharper motion clarity — no external tools needed.",
    dlss4PresetDefault: "Game Default",
    dlss4PresetLatest: "Latest (Recommended)",
    dlss4PresetK: "Preset K (DLSS 4)",
    dlss4PresetJ: "Preset J",
    dlss4PresetE: "Preset E",
    toastDlssPresetSaved: "NVIDIA DLSS 4 model preset saved for this game",
    restoreAllAction: "Restore all games",
    restoreAllConfirm: "Confirm restore all?",
    restoringAll: "Restoring...",
    toastRestoredAll: "Original game files restored cleanly",
    optiUpscalerTitle: "Upscaler Engine",
    optiFsr4Title: "AMD FSR 4.1.2 (Recommended)",
    optiFsr4Desc: "Sharpest AI upscaling — official INT8 on RX 6000/7000/9000 and INT8 Lite for RX 5000/GTX",
    optiFsr31Title: "AMD FSR 3.1 (Lighter)",
    optiFsr31Desc: "Fast analytical upscaler for heavier titles or older GPUs",
    optiXessTitle: "Intel XeSS 3",
    optiXessDesc: "Clean alternative upscaler across AMD, Intel & NVIDIA",
    optiInt8Title: "FSR 4 INT8 Compatibility Mode",
    optiInt8Auto: "Auto (RX 6000 / 7000 / 9000)",
    optiInt8Lite: "FSR 4 Lite (RX 5000 / GTX)",
    optiInt8Full: "Force Full INT8",
    optiFgTitle: "Frame Generation",
    optiFgFsr: "FSR-FG (Universal)",
    optiFgNukem: "Nukem FSR3 (via DLSS-FG)",
    optiFgOff: "Off",
    optiSpoofLabel:
      "Enable NVIDIA DXGI spoofing (Fakenvapi) to unlock DLSS inputs on GTX / AMD / Intel",
    optiWatermarkLabel: "Show live FSR 4 verification watermark in-game",
    optiProxyLabel: "Proxy DLL filename",
    optiInstallAction: "Enable FSR / OptiScaler",
    optiInstalling: "Downloading & enabling...",
    optiCredit: "Powered by free open-source OptiScaler — press Insert in-game to open overlay",
    optiGpuNoteRdna4: "Your RX 9000 GPU supports native FSR 4.1.2 (FP8) and FSR-FG 4.0.2.",
    optiGpuNoteRdna23: "Your Radeon GPU supports official FSR 4.1.2 (INT8) via FFX 2.4 + FSR-FG.",
    optiGpuNoteRdna1:
      "Auto-configured for RX 5000 with FSR 3.1 + FSR-FG and DXGI spoofing — you can also try Intel XeSS or FSR 4 Lite.",
    optiGpuNoteGtx16:
      "Auto-configured for GTX 16 with FSR 3.1 + FSR-FG and DXGI spoofing to unlock DLSS inputs in games — Intel XeSS and FSR 4 Lite are also available.",
    optiGpuNoteGtxLegacy:
      "Auto-configured for GTX with fast, stable FSR 3.1 + FSR-FG and DXGI spoofing to unlock DLSS inputs in games (FSR 4 INT8 is not recommended on GTX 1000/900).",
    optiGpuNoteLegacy:
      "Auto-configured with FSR 3.1 + FSR-FG for best stability and FPS on your GPU.",
    optiGpuNoteRtx: "Optional AMD FSR 4.1.2 / XeSS + FSR-FG engine for this game.",
    optiFsr31RecTitle: "AMD FSR 3.1 (Recommended for your GPU)",
    optiFsr4ExperimentalTitle: "AMD FSR 4.1.2 (Experimental — heavier)",
    optiGtxGuideTitle: "How to use in-game",
    optiGtxGuideSteps:
      "Click Enable here, then open the game's graphics settings and select DLSS or FSR (automatically translated to FSR 3.1 + Frame Gen). Press Insert in-game to tune settings.",
    toastOptiInstalled: "FSR 4 / OptiScaler enabled (press Insert in-game for overlay)",
    toastOptiUninstalled: "OptiScaler removed and original files restored",
    arabicPageTitle: "Arabic Translations",
    arabicPageSubtitle: "Select a game to install its Arabic translation",
    arabicSearchPlaceholder: "Search",
    arabicRefresh: "Refresh",
    arabicInstallLocal: "Install local file",
    arabicLocalSelectGame: "Choose game folder",
    arabicLocalPickPatch: "Select patch archive",
    arabicEmptyTitle: "No translations available yet",
    arabicEmptyDesc: "New games appear here automatically as they are added",
    arabicFooterNotice:
      "New translations are added continuously without requiring an app update",
    arabicInstalledBadge: "Translated",
    arabicDetectedOnPc: "Installed on PC",
    arabicInstallAction: "Install Arabic Patch",
    arabicPickFolderAndInstall: "Choose folder & install",
    arabicInstalling: "Installing...",
    arabicRemoveAction: "Remove patch",
    arabicRemoving: "Removing...",
    arabicTranslatorPrefix: "By:",
    arabicSourceLink: "Source",
    arabicInstalledLocalTitle: "Local patches",
    arabicRunInstallerAction: "Install Arabic Patch",
    arabicRunningInstaller: "Preparing...",
    arabicDefenderThreatTitle: "Windows Defender blocked this installer",
    arabicDefenderThreatDesc:
      "External community translation installers (.exe) are unsigned and can trigger Windows Defender or SmartScreen false positives. EzzFrame respects Defender and never bypasses it.",
    arabicDefenderUnavailableTitle: "Windows Defender scan could not run",
    arabicDefenderUnavailableDesc:
      "Windows Defender appears inactive on this PC (often because a third-party antivirus is installed). For your safety, EzzFrame will not launch external installers without a passing scan.",
    arabicDefenderHint:
      "If you trust the translator, open the official source page to verify or download directly, or review the alert in Windows Security → Virus & threat protection → Protection history.",
    arabicOpenOfficialSource: "Open official source",
    arabicInstallNotesTitle: "Arabic patch installed — setup notes",
    toastArabicInstalled: "Arabic patch installed",
    toastArabicInstallerLaunched: "Arabic installer opened",
    toastArabicRemoved: "Arabic patch removed and original files restored",
    savesPageTitle: "Save Files",
    savesPageSubtitle:
      "Ready-to-use saves with automatic backup and restore of your original progress",
    savesSearchPlaceholder: "Search",
    savesRefresh: "Refresh",
    savesInstallLocal: "Install local file",
    savesExportLocal: "Export save",
    savesExportMySave: "Export my save",
    savesExporting: "Exporting",
    savesInstallFromPc: "Install local file",
    savesBackupReadyTitle: "Original save backed up",
    savesBackupReadyDesc:
      "Your previous save was backed up before installing \"{title}\" and can be restored anytime",
    savesInstalledNoBackupTitle: "Save file installed",
    savesInstalledNoBackupDesc:
      "No previous save existed before installing \"{title}\"; you can remove it anytime",
    savesAutoBackupHint:
      "Your current save is backed up automatically before every install",
    savesLocalSelectTarget: "Choose the game's save folder",
    savesLocalPickFile: "Select save file or archive",
    savesExportSelectSource: "Choose the save folder to export as ZIP",
    savesExportSaveDialog: "Choose where to save the backup ZIP",
    savesEmptyTitle: "No save files available yet",
    savesEmptyDesc:
      "Catalog saves appear here automatically, or install and export local saves above",
    savesFooterNotice:
      "Your existing save folder is backed up automatically before every install",
    savesInstalledBadge: "Installed",
    savesPathDetectedBadge: "Folder ready",
    savesInstallAction: "Install",
    savesPickFolderAndInstall: "Choose folder & install",
    savesInstalling: "Installing",
    savesRestoreAction: "Restore original save",
    savesRestoring: "Restoring",
    savesOpenFolder: "Open save folder",
    savesSourceLink: "Source",
    savesSteamCloudNote:
      "Steam Cloud may overwrite replaced saves — pause it temporarily before launching",
    savesBackupNote: "Backup saved",
    savesInstalledLocalTitle: "Installed local saves",
    savesBackToGames: "Back to save files",
    savesCountSingle: "1 save",
    savesCountMany: "saves",
    savesBrowseAction: "Open",
    savesFilterChapters: "Filter chapters",
    savesAvailableTitle: "Saves & chapters",
    savesDetectedPathLabel: "Save folder",
    savesSelectAccountFolder: "Multiple profiles detected — select yours:",
    savesChangeFolder: "Change folder",
    savesReboundBadge: "Auto-bound to your Steam account",
    savesRequiresVersionPrefix: "Game version:",
    toastSaveInstalled: "Save installed with backup",
    toastSaveInstalledRebound:
      "Save installed and auto-bound to your account (SteamID + MD5)",
    toastSaveRestored: "Original save restored",
    toastSaveExported: "Save backup exported",
    rtx40MfgTitle: "Multi-Frame Generation for RTX 4000",
    rtx40MfgSubtitle:
      "Enables 3X, 4X up to 6X multipliers in DLSS Frame Generation games instead of capping at 2X",
    rtx40StepsHeading: "How to use",
    rtx40Step1Title: "Enable it from the side panel",
    rtx40Step1Desc:
      "Adds a single file beside the game executable and restores everything cleanly on disable",
    rtx40Step2Title: "Launch the game and enable Frame Generation",
    rtx40Step2Desc:
      "Turn it on in the game's graphics settings, even if the menu only shows 2X",
    rtx40CompatToggle: "If the Backspace menu doesn't open in-game",
    rtx40CompatDesc:
      "Some games do not load version.dll automatically. Switch to winmm.dll or dxgi.dll and save",
    rtx40MfgProxyLabel: "Loader DLL",
    rtx40SummaryStatus: "Status",
    rtx40SummaryHotkey: "In-game menu",
    rtx40SummaryVersion: "Version",
    toastMfgUnlockerInstalled: "Enabled — press Backspace in-game to open the menu",
    toastMfgUnlockerUninstalled: "Removed and original game files restored",
    rtx50MfgCardTitle: "NVIDIA Driver Multi-Frame Gen",
    rtx50MfgCardDesc:
      "Sets 2X, 3X, or 4X directly in the NVIDIA driver without placing files in the game folder",
    rtx50MfgProxyHint:
      "The settings below are optional on RTX 5000 and only needed for 5X or 6X",
    rtx50MfgDefault: "Game default",
    toastMfgDriverSaved: "Native NVIDIA driver Multi-Frame Gen override saved",
    spoofArchModeLabel: "Spoof GPU architecture to game",
    spoofArchAuto: "Auto",
    spoofArchForceOn: "Force enabled (1)",
    spoofArchForceOff: "Disabled (0)",
    spoofArchValueLabel: "Reported architecture",
    spoofArchValueAuto: "Auto",
    spoofArchValueAda: "Ada (RTX 4000)",
    spoofArchValueBlackwell: "Blackwell (RTX 5000)",
    summarySpoofArch: "Spoofed arch",
    modsTitle: "Game Mod Manager",
    modsSubtitle:
      "Download any mod from Nexus Mods, then pick or drop the archive here — EzzFrame routes every file safely with automatic backup and 1-click removal.",
    modsOpenNexusDirect: "Browse Mods on Nexus Mods",
    modsOpenNexusSearch: "Find Game on Nexus Mods",
    modsInstallFileAction: "Select & Install Mod File",
    modsInstallingFile: "Inspecting & installing mod...",
    modsPickFileTitle: "Choose a mod file (.zip / .7z / .rar / .pak / .asi)",
    modsDropHint: "Or drag and drop the mod archive anywhere on this screen",
    modsDropOverlayTitle: "Drop mod file here to install",
    modsDropOverlaySub: "EzzFrame will route the files into this game with automatic backup",
    modsStepsHeading: "How to install a mod in 3 steps",
    modsStep1Title: "Open Nexus Mods & download the mod",
    modsStep1Desc:
      "Click the Nexus Mods button to browse mods for this game, then choose Manual Download (.zip, .7z, or .rar).",
    modsStep2Title: "Install core frameworks (if needed)",
    modsStep2Desc:
      "If this game needs a mod loader, you will see it listed below — open-source loaders install in 1 click, and others can be downloaded officially and dropped right here.",
    modsStep3Title: "Pick or drop the mod file here",
    modsStep3Desc:
      "EzzFrame automatically places every file in the right folder, backs up overwritten files, and lets you remove any mod cleanly.",
    modsPrereqsHeading: "Core Mod Loaders & Requirements",
    modsPrereqsReadyBadge: "Ready",
    modsPrereqsMissingBadge: "Missing",
    modsPrereqsAutoInstall: "Install automatically",
    modsPrereqsInstalling: "Downloading & installing...",
    modsPrereqsDownloadOfficial: "Official download page",
    modsNoPrereqTitle: "No mod loader required",
    modsNoPrereqDesc:
      "This game loads mods directly — just download the mod file and drop it here.",
    modsInstalledHeading: "Installed Mods",
    modsEmptyInstalled:
      "No mods installed for this game yet. Grab a mod from Nexus Mods and pick or drop the file here.",
    modsFilesCount: "files",
    modsRemoveAction: "Remove",
    modsRemoving: "Removing...",
    modsSummaryEngine: "Engine / Profile",
    modsSummaryDestination: "Install path",
    modsSummaryInstalledCount: "Installed mods",
    modsSafetyFooter:
      "EzzFrame blocks untrusted .exe/.bat scripts inside mod archives and backs up any overwritten game files automatically.",
    toastModInstalled: "Mod installed cleanly",
    toastModRemoved: "Mod removed and original files restored",
    toastModPrereqInstalled: "Core framework downloaded and installed",
    modsPageSubtitle:
      "Browse all mod-supported games or open an installed game on your PC to launch Nexus Mods and install mods and frameworks safely",
    modsBackToGames: "Back to games",
    modsOpenGameAction: "Manage mods",
    modsBrowseGameAction: "View details",
    modsFilterAll: "All supported",
    modsFilterInstalled: "Installed on PC",
    modsSectionInstalled: "Installed on your PC",
    modsSectionSupported: "Supported games for mods",
    modsOnPcBadge: "On this PC",
    modsNotInstalledBannerTitle: "Game not detected on this PC yet",
    modsNotInstalledBannerDesc:
      "You can browse its Nexus Mods page and review required frameworks now. If you already own and installed it, locate its folder to start installing mods.",
    modsLocateGameFolderAction: "Locate game folder to mod",
    modsSearchNoResultsTitle: "No matching games found",
    modsSearchNoResultsHint:
      "Try a different search term, or click Add Game to add any game installed on your PC.",
    modsAutoInstallBadge: "1-click auto install",
    modsManualDropBadge: "Official download & drop",
    modsUnsupportedBadge: "Not yet available",
    modsUnsupportedCardAction: "Coming soon",
    modsUnsupportedTitle: "This game is not available in Mods yet",
    modsUnsupportedBody:
      "This game is installed on your PC, but it is not part of the supported Mods catalog yet. Support for more titles will be added in future updates.",
    modsUnsupportedHint:
      "Want us to add mod support for this game or have feedback? Reach out on our Discord server.",
    modsUnsupportedDiscordAction: "Request on Discord",
    modsLaunchToolAction: "Launch tool",
    modsSourceGitHubBadge: "GitHub • 1-Click",
    modsSourceNexusBadge: "Nexus Mods • Manual",
    modsSourceOfficialBadge: "Official site • Manual",
    modsSharedToolBadge: "Shared across games",
    modsInspectHeading: "Mod Requirement Check",
    modsInspectFormatLabel: "Detected format",
    modsInspectMissingDesc:
      "This mod requires the following tool(s) to work properly (install in 1 click or download from the official link and drop it here):",
    modsInspectReadyToInstall:
      "All requirements for this mod are now ready — click below to install it.",
    modsInspectInstallNow: "Install mod now",
    modsInspectInstallAnyway: "Install anyway",
    modsInspectCancel: "Cancel",
    modsInspectBlockedTitle: "Cannot install this file directly",
    toastModToolLaunched: "Launched mod tool",
    toastModEngineInstalled: "Mod engine detected and installed",
    arabicDropOverlayTitle: "Drop Arabic patch file to install",
    arabicDropOverlaySub:
      "Select the game folder after dropping to install (.zip / .7z / .pak) with automatic backup",
    savesDropOverlayTitle: "Drop save file to install",
    savesDropOverlaySub:
      "Select the target save folder after dropping to install with automatic backup",
    modsGridDropOverlayTitle: "Drop a game folder to add it to Mods",
    modsGridDropOverlaySub:
      "To install a mod archive, open the target game card first and drop the mod inside it",
    toastDropSelectModGameFirst:
      "Open the target game inside the Mods tab first, then drop your mod archive to install it.",
    toastDropModGameUnsupported:
      "This game is not currently supported for direct drag-and-drop mod installation.",
    toastDropNotEngineZip:
      "This ZIP is not a dlssg_for_sm86 engine package — to install a mod, Arabic patch, or save file, open the matching tab at the top.",
    toastDropArabicUnsupportedExt:
      "Drop a .zip, .7z, or .pak patch archive for local Arabic install. External .exe installers run via verified catalog entries.",
    sidebarSectionsLabel: "Sections",
    navSettings: "Settings",
    libraryPageSubtitle:
      "Configure Frame Generation, OptiScaler, and DLSS DLL upgrades for your installed games",
    filterStoreLabel: "Store",
    filterSortLabel: "Sort",
    sortModifiedFirst: "Modified first",
    sortAlphabetical: "A–Z",
    launchShort: "Play",
    badgeArabicShort: "Arabic",
    stockReadyBadge: "Stock",
    arabicTypeDirectZip: "Direct ZIP",
    arabicTypeInstaller: "Installer",
    arabicFilterOnPc: "Installed on PC",
    arabicFilterPatched: "Patched",
    arabicFilterTranslatorLabel: "Translator",
    arabicFilterTypeLabel: "Package",
    optiInt8Desc: "Automatically selects the best compatibility mode for your GPU",
    optiInt8AutoShort: "Auto",
    optiFgDesc: "Choose the Frame Generation backend bundled with OptiScaler",
    swapperAppliedBadge: "Applied",
    openOptiScalerAction: "Open FSR / OptiScaler",
    settingsPageTitle: "Settings",
    settingsPageSubtitle:
      "Appearance, library scan folders, system diagnostics, storage, and updates",
    settingsAutoSaved: "Saved automatically",
    settingsTabGeneral: "Appearance & General",
    settingsTabLibrary: "Library & Scan",
    settingsTabSystem: "System & Engines",
    settingsTabStorage: "Storage & Backups",
    settingsTabUpdates: "Updates & About",
    settingsLangLabel: "Interface language",
    settingsLangDesc: "Switch between Arabic and English with automatic layout direction",
    settingsThemeLabel: "Dark surface shade",
    settingsThemeDesc: "Choose the dark background level that fits your display",
    settingsThemeCharcoal: "Charcoal Dark",
    settingsThemeOled: "OLED Black",
    settingsAccentLabel: "Accent color",
    settingsAccentDesc: "Used for the active section indicator and enabled toggles",
    settingsAccentAuto: "Auto",
    settingsDefaultSectionLabel: "Default startup section",
    settingsDefaultSectionDesc: "Section opened automatically when EzzFrame launches",
    settingsCatalogNotifyLabel: "Catalog update notifications",
    settingsCatalogNotifyDesc:
      "Show a compact summary when new Arabic patches, saves, or mod profiles are added",
    settingsLibraryHeading: "Library & Scan Folders",
    settingsHideBlockedLabel: "Hide anti-cheat protected games",
    settingsHideBlockedDesc:
      "Hide online anti-cheat blocked titles from the library grid to reduce clutter",
    customScanDirsTitle: "Custom scan folders",
    noCustomScanDirs:
      "No custom folders added yet. Add any drive or game directory above.",
    removeFolderShort: "Remove",
    settingsDiagGpu: "GPU",
    settingsDiagHags: "GPU Scheduling",
    settingsSupported: "Supported",
    settingsUpdateDriver: "Update driver",
    settingsDefenderMissing: "Inactive",
    settingsEnginesRowTitle: "Engines & Catalogs",
    settingsSyncEnginesBtn: "Sync all now",
    settingsStorageBackups: "Game backups",
    settingsStorageCache: "Transient cache",
    settingsDataFolderTitle: "App data folder",
    settingsClearingCache: "Clearing...",
    settingsClearCacheBtn: "Clear temp cache",
    restoreAllGames: "Restore all games to stock",
    restoringAllGames: "Restoring...",
    restoreAllConfirmDesc:
      "Remove all Frame Gen / OptiScaler files and restore backed-up original DLSS DLLs",
    cancel: "Cancel",
    confirm: "Confirm restore",
    settingsAppUpdateTitle: "App version & auto-updates",
    settingsAppUpToDate: "You are running the latest version of EzzFrame",
    settingsChangelogBtn: "Changelog",
    settingsOpenSourceTitle: "Free & open source",
    settingsOpenSourceDesc:
      "Every release is built and attested via GitHub Actions with SHA-256 verification",
    settingsSecurityLink: "Security policy",
    toastCacheCleared: "Temporary cache cleared while preserving all game backups",
    toastSyncComplete: "Engines and catalogs synchronized successfully",
  },
};
