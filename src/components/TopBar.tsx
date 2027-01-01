import {
  Cloud,
  Database,
  Download,
  FolderPlus,
  HelpCircle,
  LogOut,
  Save,
  ScanSearch,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
} from "lucide-react";
import type { AspectRatio } from "../types/editor";
import { buildModeUrl, type AppRuntimeMode } from "../utils/appMode";
import type { AppThemeId } from "../data/appThemes";
import { PWAInstallButton } from "./PWAInstallButton";
import { ThemePickerButton } from "./ThemePickerButton";

interface TopBarProps {
  projectName: string;
  isDemoMode: boolean;
  keptDurationLabel: string;
  sourceDurationLabel: string;
  aspectRatio: AspectRatio;
  onChangeAspectRatio: (ratio: AspectRatio) => void;
  onUploadClick: () => void;
  onMultiUploadClick?: () => void;
  onClearVideo?: () => void;
  onClearAllMedia?: () => void;
  onUseDemo: () => void;
  onSaveProject: () => void;
  onExitProject?: () => void;
  onOpenProjectManager: () => void;
  onOpenAccount: () => void;
  onExportClick: () => void;
  onOpenTadvinBin?: () => void;
  onOpenGuide?: () => void;
  hasGuideUpdate?: boolean;
  runtimeMode?: AppRuntimeMode;
  appThemeId?: AppThemeId;
  onChangeAppTheme?: (id: AppThemeId) => void;
  styleLabel?: string;
  onOpenStylePicker?: () => void;
  savedNotice: boolean;
  signedInLabel?: string | null;
}

export function TopBar({
  projectName,
  isDemoMode,
  keptDurationLabel,
  sourceDurationLabel,
  aspectRatio,
  onChangeAspectRatio,
  onUploadClick,
  onMultiUploadClick,
  onClearVideo,
  onClearAllMedia,
  onSaveProject,
  onExitProject,
  onOpenProjectManager,
  onOpenAccount,
  onExportClick,
  onOpenTadvinBin,
  onOpenGuide,
  hasGuideUpdate = false,
  runtimeMode = "online",
  appThemeId = "amber_espresso",
  onChangeAppTheme,
  styleLabel,
  onOpenStylePicker,
  savedNotice,
  signedInLabel,
}: TopBarProps) {
  return (
    <header className="h-[48px] shrink-0 flex items-center justify-between gap-1 sm:gap-2 px-1.5 sm:px-2.5 bg-[#140F0D] border-b border-amber-200/[0.09] select-none overflow-hidden">
      {/* Zone 1: Exit Current Project + Brand + Clean Project Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 shrink">
        {onExitProject && (
          <button
            type="button"
            data-testid="exit-project-btn"
            onClick={onExitProject}
            title="ذخیره، بستن کامل و خروج از پروژه فعلی"
            aria-label="خروج از پروژه فعلی"
            className="inline-flex items-center gap-1 h-8 px-2 sm:px-2.5 text-[11px] sm:text-xs font-bold text-amber-200 bg-amber-500/12 hover:bg-amber-500/22 border border-amber-400/30 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden 2xl:inline">خروج از پروژه فعلی</span>
            <span className="hidden sm:inline 2xl:hidden">خروج از پروژه</span>
            <span className="sm:hidden">خروج</span>
          </button>
        )}

        <div className="flex items-center gap-1.5 shrink-0">
          <img
            src="/icon.svg"
            alt="تدوینگر"
            className="w-6 h-6 rounded-md shadow-sm ring-1 ring-amber-300/25 shrink-0"
          />
          <span className="hidden sm:inline text-[14px] font-extrabold tracking-tight text-[#FBF4ED] whitespace-nowrap shrink-0">
            تدوینگر
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenProjectManager}
          className="hidden xl:inline-flex items-center gap-1.5 text-[12px] text-amber-100/60 hover:text-[#FBF4ED] transition-colors whitespace-nowrap min-w-0 max-w-[130px] 2xl:max-w-[180px] cursor-pointer"
          title="مدیریت پروژه، حافظه و سطل زباله"
        >
          <Database className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{projectName}</span>
        </button>

        <span className="hidden 2xl:inline-flex items-center gap-1 text-[11px] font-mono-num text-amber-100/40 whitespace-nowrap shrink-0">
          <span className="text-amber-100/80">{keptDurationLabel}</span>
          <span>/</span>
          <span>{sourceDurationLabel}</span>
        </span>
      </div>

      {/* Zone 2: Minimal Typography Actions (Desktop) */}
      <nav className="hidden lg:flex items-center gap-2 xl:gap-2.5 2xl:gap-3 text-[11.5px] font-medium text-amber-100/75 min-w-0 overflow-x-auto scrollbar-none px-1">
        {onOpenStylePicker && (
          <button
            type="button"
            data-testid="topbar-style-btn"
            onClick={onOpenStylePicker}
            className="inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-bold text-amber-200 bg-amber-500/14 hover:bg-amber-500/24 border border-amber-400/35 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="انتخاب و تغییر سبک تدوین متصل به هوش مصنوعی"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            <span>سبک: {styleLabel || "انتخاب"}</span>
          </button>
        )}
        {onOpenTadvinBin && (
          <button
            type="button"
            data-testid="topbar-tadvinbin-btn"
            onClick={onOpenTadvinBin}
            className="inline-flex items-center gap-1.5 h-7 px-2.5 text-[11px] font-bold text-rose-200 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/35 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="آزمایشگاه تدوین‌بین: تحلیل، کالبدشکافی و ساخت پرامپت هوشمند"
          >
            <ScanSearch className="w-3.5 h-3.5" />
            تدوین‌بین
          </button>
        )}

        {onMultiUploadClick ? (
          <button
            type="button"
            data-testid="topbar-multi-upload-btn"
            onClick={onMultiUploadClick}
            className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="آپلود همزمان عکس، ویدیو، گیف و صدا با ذخیره در خزانه"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span className="hidden 2xl:inline">افزودن چند فایل</span>
            <span className="2xl:hidden">چند فایل</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onUploadClick}
            className="inline-flex items-center gap-1 hover:text-[#FBF4ED] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-amber-400" />
            {isDemoMode ? "آپلود ویدیو" : "تغییر ویدیو"}
          </button>
        )}

        {runtimeMode === "offline" && (
          <a
            href={
              typeof window !== "undefined"
                ? buildModeUrl(`${window.location.origin}${window.location.pathname}`, "online")
                : "/"
            }
            data-testid="topbar-offline-badge"
            title="در نسخه بکاپ آفلاین هستید (هوش مصنوعی محلی فعال). برای رفتن به نسخه آنلاین کلیک کنید."
            className="inline-flex items-center gap-1 h-7 px-2 rounded-md bg-amber-500/20 border border-amber-400/45 text-[10.5px] font-bold text-amber-200 whitespace-nowrap shrink-0"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-300" />
            <span>بکاپ آفلاین</span>
          </a>
        )}

        {onOpenGuide && (
          <button
            type="button"
            data-testid="topbar-guide-btn"
            onClick={onOpenGuide}
            className="relative inline-flex items-center gap-1 h-7 px-2 text-[11px] font-bold text-sky-200 bg-sky-500/12 hover:bg-sky-500/22 border border-sky-400/30 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="راهنمای دسته‌بندی شده و کجا دستور هوش مصنوعی بنویسم"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>راهنما</span>
            {hasGuideUpdate && (
              <span
                aria-label="آپدیت جدید راهنما"
                className="w-2 h-2 rounded-full bg-amber-400"
              />
            )}
          </button>
        )}

        {onChangeAppTheme && (
          <ThemePickerButton
            themeId={appThemeId}
            onChangeTheme={onChangeAppTheme}
            variant="topbar"
            align="left"
          />
        )}

        {(!isDemoMode || onClearAllMedia) && (onClearAllMedia || onClearVideo) && (
          <button
            type="button"
            data-testid="topbar-clear-all-btn"
            onClick={onClearAllMedia || onClearVideo}
            className={`inline-flex items-center gap-1 text-rose-400 hover:text-rose-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isDemoMode ? "hidden" : ""
            }`}
            title="پاک کردن کامل همه فایل‌های آپلودشده و بازگشت به فضای تمیز"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span className="hidden 2xl:inline">پاک کردن همه</span>
            <span className="2xl:hidden">پاک کردن</span>
          </button>
        )}

        <button
          type="button"
          onClick={onSaveProject}
          className="inline-flex items-center gap-1.5 hover:text-[#FBF4ED] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Save className="w-3.5 h-3.5" />
          {savedNotice ? "ذخیره شد" : "ذخیره"}
        </button>

        <button
          type="button"
          onClick={onOpenAccount}
          className={`inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            signedInLabel ? "text-emerald-400 hover:text-emerald-300" : "hover:text-amber-200"
          }`}
        >
          {signedInLabel ? <UserCheck className="w-3.5 h-3.5" /> : <Cloud className="w-3.5 h-3.5" />}
          <span className="max-w-[96px] truncate">{signedInLabel || "حساب ابری"}</span>
        </button>
      </nav>

      {/* Zone 3: Mobile Actions + Install + Warm Export CTA (aspect ratio lives in Studio preview bar) */}
      <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
        <div className="hidden md:flex">
          <PWAInstallButton showGuideWhenUnavailable />
        </div>
        <div className="md:hidden">
          <PWAInstallButton compact showGuideWhenUnavailable />
        </div>

        {onChangeAppTheme && (
          <div className="lg:hidden">
            <ThemePickerButton
              themeId={appThemeId}
              onChangeTheme={onChangeAppTheme}
              compact
              variant="topbar"
              align="left"
            />
          </div>
        )}

        {onOpenGuide && (
          <button
            type="button"
            data-testid="mobile-guide-btn"
            onClick={onOpenGuide}
            aria-label="راهنما"
            title="راهنمای دسته‌بندی شده"
            className="relative lg:hidden inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg text-sky-200 bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/30 cursor-pointer"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            {hasGuideUpdate && (
              <span
                aria-label="آپدیت جدید راهنما"
                className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-amber-400"
              />
            )}
          </button>
        )}

        {onOpenTadvinBin && (
          <button
            type="button"
            onClick={onOpenTadvinBin}
            aria-label="تدوین‌بین"
            title="تدوین‌بین: تحلیل و کالبدشکافی"
            className="lg:hidden inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg text-rose-200 bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 cursor-pointer"
          >
            <ScanSearch className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={onMultiUploadClick || onUploadClick}
          aria-label="آپلود چند فایل"
          className="lg:hidden inline-flex items-center justify-center gap-1 w-7 h-7 sm:w-auto sm:h-8 sm:px-2 text-[11px] font-medium text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
          title="افزودن همزمان ویدیو، عکس، گیف و صدا"
        >
          <FolderPlus className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">فایل‌ها</span>
        </button>

        <button
          type="button"
          onClick={onOpenAccount}
          aria-label="حساب ابری"
          className={`lg:hidden inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg cursor-pointer ${
            signedInLabel
              ? "text-emerald-300 bg-emerald-500/15"
              : "text-amber-100/75 bg-white/[0.06] hover:bg-white/[0.12]"
          }`}
        >
          {signedInLabel ? <UserCheck className="w-3.5 h-3.5" /> : <Cloud className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={onExportClick}
          className="inline-flex items-center gap-1 h-8 px-2.5 sm:px-3.5 text-[11.5px] sm:text-[12px] font-extrabold text-[#140D08] bg-gradient-to-l from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 rounded-lg shadow-[0_2px_12px_rgba(245,158,11,0.28)] transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          خروجی
        </button>
      </div>
    </header>
  );
}

