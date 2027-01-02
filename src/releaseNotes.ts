export interface ReleaseNoteItem {
  titleAr: string;
  detailAr: string;
  titleEn: string;
  detailEn: string;
}

export interface ReleaseNoteEntry {
  version: string;
  items: ReleaseNoteItem[];
}

/**
 * Add a new entry at the TOP of this list whenever you bump the app version.
 * The "What's New" modal automatically displays the matching version once after updating.
 */
export const RELEASE_NOTES: ReleaseNoteEntry[] = [
  {
    version: "1.7.0",
    items: [
      {
        titleAr: "إعادة تصميم شاملة وهادئة للواجهة مع شريط جانبي وقائمة إعدادات متكاملة",
        detailAr:
          "استبدال الشريط العلوي بشريط جانبي منظم يضم عدادات الأقسام وحالة كرت الشاشة، مع إضافة صفحة إعدادات كاملة بـ 5 أقسام (المظهر العام، المكتبة والمسح، النظام والمحركات، التخزين والنسخ، والتحديثات) تشمل وضع OLED الأسود واللون التمييزي وتنظيف الكاش المؤقت مع الحفاظ على جميع النسخ الاحتياطية",
        titleEn: "Calm monochrome desktop UI redesign with Sidebar rail & full 5-tab Settings",
        detailEn:
          "Replaced the top header with an organized sidebar rail showing section counts and GPU status, plus a complete 5-tab Settings section (Appearance & General, Library & Scan, System & Engines, Storage & Backups, Updates & About) featuring OLED dark mode, GPU-adaptive accents, and safe transient cache cleanup",
      },
      {
        titleAr: "توحيد وتهدئة التنبيهات وصفحة تفاصيل اللعبة وشارات المكتبة وفلاتر التعريب",
        detailAr:
          "إعادة تصميم جميع التنبيهات وصفحة اللعبة الداخلية وتبويبات Frame Gen و OptiScaler و DLSS Swapper بأسلوب نظيف ومريح للعين، مع إضافة شارات حالة واضحة على بطاقات الألعاب وزر تشغيل سريع وفلاتر المتجر والترتيب، وفلاتر المترجم ونوع الحزمة في قسم تعريب الألعاب",
        titleEn: "Refined calm alerts, Game Detail tabs, Library status badges & Arabic catalog filters",
        detailEn:
          "Redesigned notices and Game Detail screens (Frame Gen, OptiScaler, DLSS Swapper) with crisp headers, flat hairline rows, and custom toggle switches, added clean technical status badges, quick-launch, and Store/Sort filters to the Library, plus Translator and Package Type filters in Arabic Patches",
      },
      {
        titleAr: "إصلاح حد طول المسارات الطويلة في ويندوز (MAX_PATH) لمثبّتات التعريب",
        detailAr:
          "تقصير مسار التجهيز المؤقت لمثبّتات التعريب وإزالة المجلد المغلّف الزائد داخل ملفات ZIP تلقائياً لضمان تثبيت جميع ألعاب الكتالوج ذات الأسماء الطويلة بدون أي خطأ في مسارات ويندوز",
        titleEn: "Fixed Windows 260-char MAX_PATH errors for long Arabic patch installers",
        detailEn:
          "Compacted temporary installer staging paths and automatically stripped redundant single wrapper directories inside ZIP archives so long-named catalog entries extract and launch cleanly on Windows",
      },
    ],
  },
  {
    version: "1.6.6",
    items: [
      {
        titleAr: "تعزيز أمان التحديث الذاتي والتعريبات المحلية ودعم صلاحيات UAC التلقائية",
        detailAr:
          "تحقق إلزامي من بصمة SHA-256 عبر SHA256SUMS.txt قبل تشغيل أي تحديث للتطبيق، وحظر الملفات التنفيذية المخفية داخل أرشيفات التعريب مع إزالة التعريب المحلي السابق تلقائياً، وترقية صلاحيات UAC تلقائياً للألعاب داخل Program Files في جميع الأنظمة",
        titleEn: "Hardened self-updater SHA-256 verification, local Arabic patch safety & automatic UAC elevation",
        detailEn:
          "Added mandatory SHA256SUMS.txt checksum verification before launching app updates, blocked hidden executables/scripts inside Arabic patch archives while cleaning prior local patches automatically, and added seamless UAC elevation for games installed inside Program Files across all engines",
      },
      {
        titleAr: "تطوير DLSS Swapper للألعاب متعددة الملفات + شريط سرعة التحميل الحي في كل الأقسام",
        detailAr:
          "كشف وتبديل جميع نسخ ملفات DLSS / Streamline المتعددة داخل ألعاب Unreal Engine 5 بنسخ احتياطية مستقلة وإظهارها ضمن فلتر الألعاب المعدّلة، مع تفعيل مؤشر نسبة وسرعة التحميل المباشر للتعريبات وملفات الحفظ وأدوات المودات",
        titleEn: "Multi-copy UE5 DLSS Swapper support + live download progress & speed across all sections",
        detailEn:
          "Detects and swaps every DLL copy inside multi-plugin Unreal Engine 5 layouts with independent backups, integrates swapped games into the Modified filter and Restore All button, and enables live download progress & speed bars for Arabic patches, save files, and mod loaders",
      },
      {
        titleAr: "إصلاح روابط Nexus Mods وأغلفة Steam الحديثة وتوجيه السحب والإفلات وسلاسة التشغيل",
        detailAr:
          "تصحيح روابط Nexus Mods لـ 5 ألعاب ودعم روابط أغلفة Steam الحديثة ذات البصمة تلقائياً، وربط السحب والإفلات بالقسم النشط، وتسريع فتح المكتبات الكبيرة بفك أقفال الفحص، ومطابقة اتجاه الواجهة LTR/RTL عند التبديل للإنجليزية",
        titleEn: "Fixed Nexus Mods slugs, hashed Steam covers, context-aware Drag & Drop & startup performance",
        detailEn:
          "Fixed 5 Nexus Mods game URLs, added automatic fallback for hashed Steam CDN cover artwork, made Drag & Drop context-aware per active section, eliminated startup mutex contention on large libraries, and aligned LTR/RTL layout direction when switching to English",
      },
    ],
  },
  {
    version: "1.6.5",
    items: [
      {
        titleAr: "تهيئة تلقائية لملفات INI في ألعاب Bethesda وتفعيل مودات Lua في UE4SS",
        detailAr:
          "تفعيل ArchiveInvalidation تلقائياً في SkyrimCustom.ini و Fallout4Custom.ini و StarfieldCustom.ini، وتسجيل مودات Lua تلقائياً داخل ue4ss/Mods/mods.txt مع إضافة تنبيه -fileopenlog لألعاب UE4/UE5 التي تتطلبه",
        titleEn: "Automatic Bethesda ArchiveInvalidation INI setup & UE4SS mods.txt activation",
        detailEn:
          "Automatically enables loose-file ArchiveInvalidation in Skyrim SE, Fallout 4, and Starfield Custom.ini files, registers installed Lua mods in ue4ss/Mods/mods.txt, and adds -fileopenlog launch guidance for UE4/UE5 titles that need it",
      },
      {
        titleAr: "إضافة 11 مشغّلاً ومكتبة مودات أساسية جديدة (106 محركاً في قاعدة البيانات)",
        detailAr:
          "تثبيت بضغطة زر لـ BaseMod و StSLib (Slay the Spire)، و RedLoader (Sons Of The Forest)، و PalSchema (Palworld)، و FusionFix (GTA IV)، و CLEO 5 و ModLoader (GTA SA/VC)، و BepInEx Configuration Manager (Unity)، مع دعم OBSE64 و Satisfactory Mod Manager و GTA V Gameconfig",
        titleEn: "11 new core mod loaders & frameworks added (106 engines in catalog)",
        detailEn:
          "Adds 1-click GitHub installs for BaseMod & StSLib (Slay the Spire), RedLoader (Sons Of The Forest), PalSchema (Palworld), FusionFix (GTA IV), CLEO 5 & ModLoader (GTA SA/VC), and BepInEx Configuration Manager (Unity), plus guided support for OBSE64, Satisfactory Mod Manager, and GTA V Gameconfig",
      },
      {
        titleAr: "إصلاح دقة كشف المشغّلات ومسارات التشغيل و REFramework التلقائي",
        detailAr:
          "إزالة الكشف الخاطئ لـ Fluffy Mod Manager و Online Content Unlocker و Control Loose Files Loader و ndmodloader و DXHR ModHook، وتصحيح مسار تشغيل ME3TweaksModManager، ومعالجة ألعاب RE Engine المكتشفة تلقائياً بسلاسة",
        titleEn: "Fixed prerequisite detection accuracy, launch paths & auto RE Engine handling",
        detailEn:
          "Eliminated false positives in Fluffy Mod Manager, RDR2 Online Content Unlocker, Control Loose Files Loader, ndmodloader, and DXHR ModHook detection, fixed ME3TweaksModManager launch path discovery, and fixed fallback handling for auto-detected RE Engine games",
      },
    ],
  },
  {
    version: "1.6.4",
    items: [
      {
        titleAr: "تطوير نظام ملفات الحفظ + ربط تلقائي لحساب Steam في Sekiro و Elden Ring",
        detailAr:
          "إعادة توقيع تلقائية لملفات FromSoftware (.sl2) برقم SteamID64 وإعادة حساب MD5 لمنع تعليق التحميل، مع فحص أمان الأرشيفات، وخيار اختيار مجلد الحساب عند تعدد الحسابات",
        titleEn: "Upgraded Save Files engine + automatic SteamID64/MD5 re-signing for Sekiro & Elden Ring",
        detailEn:
          "Automatically re-signs unencrypted FromSoftware (.sl2) saves with your SteamID64 and updated MD5 checksums, adds archive safety checks, and lets you choose between multiple detected profile folders",
      },
      {
        titleAr: "إشعار تلقائي بالإضافات الجديدة داخل الأقسام + نافذة رسائل المجتمع",
        detailAr:
          "عند إضافة تعريبات أو تخزينات أو ألعاب مودات جديدة بدون تحديث التطبيق، تظهر قائمة مختصرة ثابتة الحجم وقابلة للتمرير، كما تم تحسين نافذة «ما الجديد» وإضافة دعم رسائل المطور من GitHub",
        titleEn: "Automatic new-additions list per section + remote developer announcements",
        detailEn:
          "Automatically highlights newly added Arabic patches, saves, and mod profiles in a compact scrollable modal without app updates, plus fixed-height scrolling in What's New and remote GitHub announcements",
      },
      {
        titleAr: "تحسين الإعداد الموصى به في توليد الإطارات (2X + مطابق للأصلي + نمط C)",
        detailAr:
          "تحديث خيار Recommended ليعتمد مضاعف 2X مع مستوى التحسين 1 (مطابق للأصلي) ونمط المعالجة السريع C لأفضل ثبات وسلاسة، مع توضيح عمل Frame Generation على كروت RTX 3000 و 2000",
        titleEn: "Refined Frame Generation Recommended preset (2X + Bit-exact + Preset C)",
        detailEn:
          "Updated the Recommended preset to 2X multiplier, tier 1 (Bit-exact), and fast Preset C, along with clear guidance explaining native Frame Gen requirements and RTX 3000/2000 support",
      },
      {
        titleAr: "توضيحات أوضح في DLSS Swapper وتعريب الألعاب",
        detailAr:
          "إضافة شرح مختصر لفائدة ترقية ملفات DLSS في الألعاب القديمة، وتوجيه مهم في قسم التعريب حول قراءة تعليمات ملفات .exe وتبديل اللغة داخل اللعبة عند الحاجة",
        titleEn: "Clearer guidance in DLSS Swapper and Arabic Patches",
        detailEn:
          "Added a concise explanation of DLSS Swapper's image clarity and performance benefits, plus pre-install guidance for Arabic .exe installers, dedicated launchers, and in-game language switching",
      },
    ],
  },
  {
    version: "1.6.3",
    items: [
      {
        titleAr: "دعم ألعاب القصة الهجينة (مثل GTA V و Elden Ring) مع تحذير دائم للأونلاين",
        detailAr:
          "فصل ألعاب الأونلاين التنافسية الصرفة عن الألعاب التي تحتوي على طور قصة وأونلاين، مما يتيح تفعيل توليد الإطارات و OptiScaler و DLSS Swapper والمودات والتعريب وملفات الحفظ في طور القصة مع عرض تحذير واضح ودائم لعدم الدخول للأونلاين قبل إزالة التعديلات",
        titleEn: "Hybrid Story/Online support (GTA V, Elden Ring, etc.) with persistent warning",
        detailEn:
          "Separated competitive online-only games from hybrid Story + Online titles so you can use Frame Gen, OptiScaler, DLSS Swapper, mods, Arabic patches, and save files in Story/Offline mode with a persistent reminder to remove changes before playing online",
      },
      {
        titleAr: "زر «تحديث الألعاب» بدون الحاجة لإعادة تشغيل التطبيق",
        detailAr:
          "أصبح زر تحديث قائمة الألعاب واضحاً في جميع الأقسام ويعيد فحص الألعاب المثبتة حديثاً على جهازك فوراً في مكتبة الألعاب والمودات والتعريب وملفات الحفظ",
        titleEn: "Refresh games without restarting the app",
        detailEn:
          "Added clear Refresh Games controls across sections so newly installed titles are detected immediately in Library, Mods, Arabic Patches, and Save Files without relaunching EzzFrame",
      },
      {
        titleAr: "ترتيب ألعابك المثبتة أعلى صفحة تعريب الألعاب",
        detailAr:
          "تظهر الألعاب المثبتة على جهازك (والتعريبات المفعّلة) في أعلى صفحة تعريب الألعاب تلقائياً، وتظهر باقي ألعاب الكتالوج أسفلها",
        titleEn: "Installed games prioritized at the top of Arabic Patches",
        detailEn:
          "Games detected on your PC (and already-installed patches) now appear first at the top of Arabic Patches, with the rest of the catalog listed cleanly below",
      },
      {
        titleAr: "زر التحقق من تحديثات التطبيق في الشريط العلوي",
        detailAr:
          "يمكنك الآن التحقق يدوياً من وجود إصدار جديد على GitHub في أي وقت من الزر الموجود في الزاوية العلوية للتطبيق",
        titleEn: "Manual Check for Updates button in the top bar",
        detailEn:
          "Check GitHub for new EzzFrame releases anytime directly from the Updates button in the top corner",
      },
    ],
  },
  {
    version: "1.6.2",
    items: [
      {
        titleAr: "إلغاء الحظر الخاطئ عن ألعاب التعريب في الكتالوج الرسمي",
        detailAr:
          "إصلاح مطابقة كلمات Anti-Cheat العامة (مثل squad و new world) التي كانت تحظر بالخطأ ألعاباً مثل Men of War: Assault Squad 2 و Professor Layton، والسماح بتثبيت تعريبات الطور الفردي الموثّقة في الكتالوج لألعاب مثل ARMORED CORE VI و Halo: MCC و Halo Infinite و GTA V Enhanced و Sniper Elite 5/Resistance",
        titleEn: "Fixed false-positive anti-cheat blocks on Arabic catalog games",
        detailEn:
          "Tightened loose anti-cheat substring matching (squad, new world, smite) that falsely blocked Men of War: Assault Squad 2 and Professor Layton, and allowed curated single-player/campaign Arabic patches for titles with optional multiplayer anti-cheat (ARMORED CORE VI, Halo MCC, Halo Infinite, GTA V Enhanced, Sniper Elite 5/Resistance)",
      },
      {
        titleAr: "التحقق من مجلد اللعبة عبر CheckFiles قبل الاستخراج المباشر",
        detailAr:
          "التأكد من وجود ملفات اللعبة المتوقعة (CheckFiles) قبل الاستخراج المباشر لملفات .tarib لمنع فك التعريب في مجلد خاطئ، مع التحويل التلقائي للمثبّت الموثّق عند عدم تطابق المسار",
        titleEn: "Validate CheckFiles before native .tarib extraction",
        detailEn:
          "Verifies at least one expected CheckFiles target exists in the chosen folder before native .tarib extraction, automatically falling back to the verified installer when the folder does not match",
      },
      {
        titleAr: "حماية التعريب المثبّت مسبقاً عند فشل إعادة التثبيت",
        detailAr:
          "تأجيل إزالة التعريب السابق حتى نجاح التحميل والتحقق من بصمة SHA-256 وفحص Windows Defender، مع مزامنة الحالة تلقائياً لتجنب بقاء شارة «مُثبت» إذا لم يكتمل التثبيت",
        titleEn: "Preserve existing Arabic patch on failed reinstall",
        detailEn:
          "Defers removing a previously installed patch until download, SHA-256, and Defender verification all pass, and keeps tracked manifest state synchronized if an installer exits without changes",
      },
    ],
  },
  {
    version: "1.6.1",
    items: [
      {
        titleAr: "إصلاح تثبيت جميع ألعاب التعريب التي تستخدم باتش ثنائي (مثل Ori و Metro Exodus و Sekiro)",
        detailAr:
          "فحص شامل لجميع الـ 277 لعبة في كتالوج التعريبات وإصلاح اكتشاف جميع صيغ الباتش والخطافات الخاصة (.tarib_patch و .tarib و .tarib_append و .tpatch و .asrpatch و UeMerge و RemoveDirs و IniValues و _tarib_me3 و %USERPROFILE%) لتعمل عبر المثبّت الموثّق تلقائياً بدل استخراج ملفات غير مطبّقة",
        titleEn: "Fixed Arabic patch installation for all binary-patched games (Ori, Metro Exodus, Sekiro, etc.)",
        detailEn:
          "Audited all 277 Arabic catalog entries and switched native .tarib extraction to a strict allowlist so games using binary patches (.tarib_patch, .tarib, .tarib_append, .tpatch, .asrpatch), custom hooks (UeMerge, RemoveDirs, IniValues, _tarib_me3), or env-var paths automatically run the verified installer",
      },
      {
        titleAr: "التحقق الذكي من بصمة المثبّت الداخلي لمنع توقف التحميل عند تحديث التعريبات",
        detailAr:
          "التحقق من بصمة SHA-256 لملف Tarib_Installer.exe بالذاكرة مباشرة دون فكّه على القرص، مما يسمح باستمرار التحميل تلقائياً عند تحديث ملف الترجمة .tarib مع حظر أي ملف تنفيذي معدّل أو غير موثوق",
        titleEn: "Resilient in-memory installer EXE SHA-256 verification",
        detailEn:
          "Verifies the pinned inner installerExeSha256 directly in memory before extraction so upstream .tarib translation updates keep working immediately while blocking any modified or tampered executable",
      },
      {
        titleAr: "تحسين رسائل الأخطاء واتجاه النص في الإشعارات",
        detailAr:
          "إصلاح اتجاه النص (RTL/LTR) في إشعارات الأخطاء وعرض تفاصيل أوضح عند عدم تطابق البصمة، مع فحص أمان إضافي يمنع استخراج السكربتات أو الملفات التنفيذية من المسار المباشر",
        titleEn: "Improved error toast direction & native extraction hardening",
        detailEn:
          "Fixed bidirectional text alignment on toast alerts, added short expected/actual hash diagnostics on mismatch, and hardened native .tarib extraction against executable/script payloads",
      },
    ],
  },
  {
    version: "1.6.0",
    items: [
      {
        titleAr: "إضافة 45 مكتبة أساسية ومحرك مودات جديد (أكثر من 95 أداة إجمالاً)",
        detailAr:
          "تم سد النقص في المكتبات الأساسية التي تعتمد عليها المودات لتعمل — بما فيها Codeware و Mod Settings و Input Loader و Native Settings UI لـ Cyberpunk 2077، و Address Library و SkyUI/MCM و JohnnyGuitar/JIP لألعاب Bethesda، و BG3MM و ImpUI و MCM و Native Mod Loader لـ Baldur's Gate 3، و LemonUI و HeapAdjuster و Packfile Limit لـ GTA V، و ScriptHookRDR2.NET و Online Content Unlocker لـ RDR2",
        titleEn: "45 new core mod libraries & engines (95 total tools)",
        detailEn:
          "Added missing foundational mod dependencies across the catalog: Codeware, Mod Settings, Input Loader & Native Settings UI (Cyberpunk 2077), Address Library, SkyUI/MCM & JohnnyGuitar/JIP (Bethesda), BG3MM, ImpUI, MCM & Native Mod Loader (BG3), LemonUI, HeapAdjuster & Packfile Limit (GTA V), and ScriptHookRDR2.NET & Online Content Unlocker (RDR2)",
      },
      {
        titleAr: "دعم Unity IL2CPP و MelonLoader ومكتبات الألعاب المتخصصة بضغطة زر",
        detailAr:
          "إضافة BepInEx 6 (IL2CPP x64) و MelonLoader (x64) مع دعم التحميل التلقائي لإصدارات GitHub المسبقة (Prereleases)، وإضافة Nautilus (Subnautica) و Jötunn (Valheim) و Lumafly (Hollow Knight) و Reloaded-II لـ Persona 3 Reload و Essentials/Costume Framework لـ Persona 5 Royal و ndmodloader لـ The Last of Us",
        titleEn: "Unity IL2CPP, MelonLoader & game-specific 1-click libraries",
        detailEn:
          "Added 1-click GitHub installs for BepInEx 6 (IL2CPP), MelonLoader, Subnautica Nautilus, Valheim Jötunn, Hollow Knight Lumafly, Persona 3 Reload Reloaded-II, Persona 5 Royal Essentials/Costume Framework, and The Last of Us ndmodloader",
      },
      {
        titleAr: "تغطية 18 لعبة إضافية كانت بدون محرك مودات",
        detailAr:
          "إضافة الرباعي الأساسي لـ Bannerlord (Harmony و ButterLib و UIExtenderEx و MCM) بضغطة زر، و Harmony و HugsLib لـ RimWorld، و Script Merger لـ Witcher 3، و XML Injector لـ Sims 4، و Chairloader لـ Prey، و AML لـ XCOM 2، و Irony Mod Manager لألعاب Paradox، و AMUMSS لـ No Man's Sky، و RPFM لـ Total War، و Quick Configuration لـ Fallout 76، و ACSE لـ Planet Zoo/JWE2، و Special K لـ NieR",
        titleEn: "Core mod engines for 18 previously uncovered games",
        detailEn:
          "Added 1-click Bannerlord core stack (Harmony, ButterLib, UIExtenderEx, MCM), RimWorld Harmony & HugsLib, Witcher 3 Script Merger, Sims 4 XML Injector, Prey Chairloader, XCOM 2 AML, Paradox Irony Mod Manager, No Man's Sky AMUMSS, Total War RPFM, Fallout 76 Quick Configuration, Planet Zoo/JWE2 ACSE & NieR Special K",
      },
      {
        titleAr: "تحسين الفحص الذكي والحفاظ على بنية مجلدات المودات",
        detailAr:
          "توسيع الفحص الذكي ليشمل Bannerlord و RimWorld و Sims 4 و BG3 و SKSE/F4SE/SFSE .dll (مع تنبيه Address Library تلقائياً)، وإصلاح الحفاظ على مجلدات SKSE/F4SE/SFSE/NVSE/NativeMods عند فك الأرشيف",
        titleEn: "Smarter archive inspection & preserved plugin folder roots",
        detailEn:
          "Extended pre-install archive checks for Bannerlord, RimWorld, Sims 4, BG3, and Bethesda SKSE/F4SE/SFSE .dll mods (including Address Library detection), and preserved top-level SKSE/F4SE/SFSE/NVSE/NativeMods folders during extraction",
      },
    ],
  },
  {
    version: "1.5.9",
    items: [
      {
        titleAr: "قاعدة بيانات ذكية شاملة لأدوات ومحرّكات المودات",
        detailAr:
          "يتعرف التطبيق الآن تلقائياً على أكثر من 45 أداة ومشغّل مودات (مثل Fluffy Mod Manager و REFramework و UE4SS و BepInEx و Mod Engine 2 وغيرها) مع توضيح أي مود يحتاج أي أداة ومزامنة تلقائية لقاعدة البيانات أونلاين",
        titleEn: "Universal Mod Engine Database with auto-sync",
        detailEn:
          "Recognizes 45+ mod engines and loaders (Fluffy Mod Manager, REFramework, UE4SS, BepInEx, Mod Engine 2, etc.), clearly explains which mods need which tool, and auto-syncs definitions online",
      },
      {
        titleAr: "فحص ذكي للمودات قبل التثبيت",
        detailAr:
          "يفحص EzzFrame محتوى أرشيف المود تلقائياً (modinfo.ini، natives/، .lua، .xl، .pak، .asi، SKSE/F4SE/SFSE وغيرها) ويخبرك فوراً بالأداة الناقصة مع زر تثبيت تلقائي من GitHub أو الرابط الرسمي لـ Nexus Mods",
        titleEn: "Smart pre-install mod inspection",
        detailEn:
          "Inspects mod archives before installation (modinfo.ini, natives/, .lua, .xl, .pak, .asi, SKSE/F4SE/SFSE, etc.) and surfaces missing tools with 1-click GitHub install or official Nexus links",
      },
      {
        titleAr: "دعم كامل لـ Fluffy Mod Manager وألعاب RE Engine (ومنها RE3)",
        detailAr:
          "اسحب أرشيف Fluffy Mod Manager مرة واحدة ليُثبّت كأداة مشتركة لجميع ألعاب RE Engine و Capcom و PlayStation PC، مع زر «تشغيل الأداة» مباشرة وتوجيه مودات الملابس والشخصيات تلقائياً إلى Games/<Game>/Mods/",
        titleEn: "Full Fluffy Mod Manager & RE Engine support",
        detailEn:
          "Drop Fluffy Mod Manager once to share it across all RE Engine, Capcom & PlayStation PC titles with direct Launch support and automatic routing into Games/<Game>/Mods/",
      },
      {
        titleAr: "التعرف التلقائي عند سحب أدوات المودات وتشغيلها من التطبيق",
        detailAr:
          "إضافة دعم Street Fighter 6 وترقية Sleeping Dogs ModLoader للتحميل التلقائي من GitHub، مع التعرف الآمن على أدوات المودات عند سحبها وإظهار زر تشغيل مباشر للأدوات المستقلة",
        titleEn: "Auto-recognition & direct launch for mod tools",
        detailEn:
          "Added Street Fighter 6 support, upgraded Sleeping Dogs ModLoader to 1-click GitHub install, safely recognizes dropped mod managers, and adds a direct Launch button for installed tools",
      },
    ],
  },
  {
    version: "1.5.8",
    items: [
      {
        titleAr: "إصلاح عاجل لاتصال HTTPS وتحديثات التطبيق",
        detailAr:
          "ربط محرك شهادات الويندوز (native-tls) صراحةً مع ureq لإصلاح فشل التحميل والتحديث التلقائي الذي ظهر في 1.5.6 و 1.5.7",
        titleEn: "Critical HTTPS and auto-update fix",
        detailEn:
          "Explicitly attached the Windows native-tls connector to ureq, fixing HTTPS downloads and update checks broken in 1.5.6 and 1.5.7",
      },
      {
        titleAr: "شريط تحميل مباشر مع سرعة الإنترنت",
        detailAr:
          "يعرض النسبة المئوية والحجم المحمّل والسرعة اللحظية في Frame Gen و DLSS Swapper و OptiScaler و RTX 40 MFG",
        titleEn: "Live download progress and speed",
        detailEn:
          "Shows percentage, downloaded size, and real-time speed across Frame Gen, DLSS Swapper, OptiScaler, and RTX 40 MFG",
      },
      {
        titleAr: "استقرار أفضل للاتصال بالشبكة",
        detailAr:
          "دعم شهادات الويندوز لحل تعارض برامج الحماية مثل Kaspersky و ESET مع قراءة إعدادات Proxy الويندوز تلقائياً",
        titleEn: "More reliable networking",
        detailEn:
          "Uses Windows native TLS certificates to avoid antivirus HTTPS conflicts and detects Windows System Proxy automatically",
      },
      {
        titleAr: "إصلاح تعليق زر «جاري التفعيل»",
        detailAr:
          "منع تشغيل تنزيلين لحزمة المحرك بالتوازي مع إعادة محاولة تلقائية حتى 3 مرات عند تقطيع الإنترنت",
        titleEn: "Fixed stuck activation state",
        detailEn:
          "Serializes concurrent engine downloads and retries automatically up to 3 times on unstable connections",
      },
      {
        titleAr: "إصلاح أخطاء DLSS Swapper",
        detailAr:
          "حذف الكاش التالف تلقائياً، إضافة User-Agent سليم لتجنب رفض السيرفر، وتجاوز ملفات DLL المقيدة للقراءة فقط",
        titleEn: "DLSS Swapper reliability fixes",
        detailEn:
          "Automatically purges corrupt cached archives, sends a proper User-Agent header, and clears Read-Only DLL flags",
      },
    ],
  },
];

export function getReleaseNotesForVersion(appVersion: string): ReleaseNoteEntry {
  const clean = appVersion.trim().replace(/^v/i, "");
  return (
    RELEASE_NOTES.find((r) => r.version.toLowerCase() === clean.toLowerCase()) ??
    RELEASE_NOTES[0]
  );
}
