import { useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Cpu,
  Gauge,
  Layers,
  Loader2,
  RefreshCw,
  Smartphone,
  XCircle,
  Zap,
} from "lucide-react";
import type {
  PerformanceProfile,
  ProxyMediaRecord,
  ProxySettings,
} from "../types/editor";
import {
  DEVICE_FAMILIES,
  getDeviceFamily,
  getProfileMeta,
  getProfilesForFamily,
  type DeviceFamilyId,
} from "../utils/deviceProfiles";
import { formatBytes } from "../utils/exportPlanner";
import { getMemoryHealthSnapshot } from "../utils/multitrackOps";
import { ProxyPanel } from "./ProxyPanel";

interface StudioPerfProxyBarProps {
  projectName: string;
  sourceSizeBytes: number;
  sourceDurationSec: number;
  sourceWidth?: number;
  sourceHeight?: number;
  isDemoMode: boolean;
  performanceProfile: PerformanceProfile;
  onChangePerformanceProfile: (profile: PerformanceProfile) => void;
  onApplyDevicePreset: (profile: PerformanceProfile) => void;
  proxySettings: ProxySettings;
  proxyRecords: ProxyMediaRecord[];
  proxyGenerating: boolean;
  proxyDiskBytes: number;
  activeDecoderCount: number;
  freeBytes?: number | null;
  onChangeProxySettings: (patch: Partial<ProxySettings>) => void;
  onGenerateMainProxy: () => void;
  onCancelProxy: () => void;
  onDeleteProxy: (mediaId: string) => void;
  onClearAllProxies: () => void;
  onRelinkOriginal: () => void;
}

interface TierButton {
  id: string;
  label: string;
  hint: string;
  profile: PerformanceProfile;
  matches: PerformanceProfile[];
}

const TIER_BUTTONS: TierButton[] = [
  {
    id: "weak",
    label: "ضعیف",
    hint: "پیش‌نمایش ۵۰٪ · پروکسی 360p (کمترین لگ)",
    profile: "lite",
    matches: ["lite"],
  },
  {
    id: "mid",
    label: "متوسط",
    hint: "پیش‌نمایش ۶۷٪ · پروکسی 480p (نوت ۱۴)",
    profile: "balanced",
    matches: ["balanced", "s24_eco"],
  },
  {
    id: "good",
    label: "مناسب",
    hint: "پیش‌نمایش روان · پروکسی 720p / 1080p",
    profile: "high",
    matches: ["high", "s24_balanced"],
  },
  {
    id: "strong",
    label: "قوی",
    hint: "وضوح ۱۰۰٪ · رندر 8K (S24 اولترا)",
    profile: "s24_ultra_8k",
    matches: ["s24_ultra_8k"],
  },
];

export function StudioPerfProxyBar({
  projectName,
  sourceSizeBytes,
  sourceDurationSec,
  sourceWidth,
  sourceHeight,
  isDemoMode,
  performanceProfile,
  onChangePerformanceProfile,
  onApplyDevicePreset,
  proxySettings,
  proxyRecords,
  proxyGenerating,
  proxyDiskBytes,
  activeDecoderCount,
  freeBytes = null,
  onChangeProxySettings,
  onGenerateMainProxy,
  onCancelProxy,
  onDeleteProxy,
  onClearAllProxies,
  onRelinkOriginal,
}: StudioPerfProxyBarProps) {
  const [expanded, setExpanded] = useState(false);

  const activeMeta = getProfileMeta(performanceProfile);
  const activeFamily = getDeviceFamily(performanceProfile);
  const familyProfiles = getProfilesForFamily(activeFamily);
  const mainProxy = proxyRecords.find((r) => r.sourceKind === "main_video");
  const mem = getMemoryHealthSnapshot();

  const proxyStatusColor =
    mainProxy?.status === "ready"
      ? "bg-emerald-400"
      : mainProxy?.status === "generating"
      ? "bg-amber-400 animate-pulse"
      : proxySettings.enabled
      ? "bg-amber-400/70"
      : "bg-amber-100/25";

  const proxyStatusText =
    mainProxy?.status === "generating"
      ? `${mainProxy.progress}%`
      : mainProxy?.status === "ready"
      ? "آماده"
      : proxySettings.enabled
      ? proxySettings.resolution
      : "خاموش";

  return (
    <div
      data-testid="studio-perf-proxy-bar"
      className="relative z-[65] shrink-0 bg-[#120D0B]/95 border-b border-amber-200/[0.1] backdrop-blur-md select-none"
    >
      {/* Sleek responsive control bar right above the studio preview */}
      <div className="min-h-[38px] px-2 sm:px-3.5 py-1.5 sm:py-1 flex flex-wrap sm:flex-nowrap items-center justify-between gap-y-1.5 gap-x-2">
        {/* Right side: Device strength selector (ضعیف / متوسط / مناسب / قوی) */}
        <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto min-w-0">
          <span
            className="inline-flex items-center gap-1 text-[10.5px] font-bold text-amber-200/80 whitespace-nowrap shrink-0"
            title="انتخاب قدرت گوشی و وضوح پیش‌نمایش"
          >
            <Smartphone className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="hidden sm:inline">قدرت گوشی:</span>
          </span>

          <div
            role="group"
            aria-label="انتخاب وضعیت گوشی"
            className="flex sm:inline-flex flex-1 sm:flex-none items-center p-0.5 rounded-lg bg-[#1A1310] border border-amber-200/[0.1]"
          >
            {TIER_BUTTONS.map((tier) => {
              const active = tier.matches.includes(performanceProfile);
              return (
                <button
                  key={tier.id}
                  type="button"
                  data-testid={`studio-tier-${tier.id}`}
                  title={tier.hint}
                  onClick={() => onApplyDevicePreset(tier.profile)}
                  className={`flex-1 sm:flex-none h-6 px-2 sm:px-2.5 rounded-md text-[10.5px] font-bold whitespace-nowrap cursor-pointer transition-all text-center ${
                    active
                      ? "bg-gradient-to-l from-amber-400 to-orange-500 text-[#140D08] shadow-sm"
                      : "text-amber-100/65 hover:text-[#FBF4ED] hover:bg-white/[0.06]"
                  }`}
                >
                  {tier.label}
                </button>
              );
            })}
          </div>

          <span className="hidden xl:inline-flex items-center gap-1 text-[10px] text-amber-100/50 whitespace-nowrap shrink-0">
            <Gauge className="w-3 h-3 text-amber-300/70" />
            <span>{DEVICE_FAMILIES[activeFamily].shortLabel}</span>
            <span>·</span>
            <span className="font-mono-num">{Math.round(activeMeta.previewScale * 100)}%</span>
          </span>
        </div>

        {/* Left side: Quick Proxy controls + expand full panel */}
        <div className="flex items-center justify-between sm:justify-end gap-1.5 w-full sm:w-auto shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            {/* Quick Proxy toggle */}
            <button
              type="button"
              data-testid="studio-proxy-toggle-btn"
              onClick={() => onChangeProxySettings({ enabled: !proxySettings.enabled })}
              title="فعال/غیرفعال کردن پخش با پروکسی سبک"
              className={`inline-flex items-center gap-1.5 h-6 px-2 rounded-md border text-[10.5px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                proxySettings.enabled
                  ? "bg-amber-500/16 border-amber-400/40 text-amber-200 hover:bg-amber-500/24"
                  : "bg-[#1A1310] border-amber-200/[0.1] text-amber-100/55 hover:text-[#FBF4ED]"
              }`}
            >
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${proxyStatusColor}`} />
              <Layers className="w-3 h-3 shrink-0" />
              <span>پروکسی</span>
              <span dir="ltr" className="font-mono-num text-[9.5px] opacity-85">
                {proxyStatusText}
              </span>
            </button>

            {/* Generate / Cancel Proxy quick action */}
            {!proxyGenerating ? (
              <button
                type="button"
                data-testid="studio-proxy-build-btn"
                onClick={onGenerateMainProxy}
                title="ساخت پروکسی پس‌زمینه برای ادیت بدون لگ"
                className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-white/[0.06] hover:bg-white/[0.12] border border-amber-200/[0.12] text-[10.5px] font-semibold text-amber-100/85 whitespace-nowrap cursor-pointer transition-colors"
              >
                <RefreshCw className="w-3 h-3 text-amber-300" />
                <span>{mainProxy?.status === "ready" ? "بازسازی" : "ساخت پروکسی"}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={onCancelProxy}
                className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-rose-500/20 hover:bg-rose-500/30 border border-rose-400/40 text-[10.5px] font-bold text-rose-200 whitespace-nowrap cursor-pointer"
              >
                <Loader2 className="w-3 h-3 animate-spin" />
                <XCircle className="w-3 h-3" />
                <span className="font-mono-num">{mainProxy?.progress ?? 0}%</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Compact RAM/decoder indicator (desktop) */}
            <span
              className="hidden lg:inline-flex items-center gap-1 px-1.5 h-6 rounded-md bg-[#1A1310] border border-amber-200/[0.08] text-[9.5px] font-mono-num text-amber-100/60 whitespace-nowrap"
              title="تعداد دیکودر فعال ویدیو"
            >
              <Cpu className="w-3 h-3 text-emerald-400/80" />
              <span>
                {activeDecoderCount}/{mem.recommendedMaxDecoders}
              </span>
            </span>

            {/* Expand detailed drawer */}
            <button
              type="button"
              data-testid="studio-perf-expand-btn"
              onClick={() => setExpanded((v) => !v)}
              className={`inline-flex items-center gap-1 h-6 px-2 rounded-md border text-[10.5px] font-bold whitespace-nowrap cursor-pointer transition-colors ${
                expanded
                  ? "bg-amber-400 text-[#140D08] border-amber-300"
                  : "bg-[#1A1310] hover:bg-[#241A15] border-amber-200/[0.12] text-amber-200"
              }`}
            >
              <Zap className="w-3 h-3" />
              <span>تنظیمات</span>
              {expanded ? (
                <ChevronUp className="w-3 h-3" />
              ) : (
                <ChevronDown className="w-3 h-3" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Expandable Pro Device & Proxy Drawer overlaying top of preview stage */}
      {expanded && (
        <div
          data-testid="studio-perf-proxy-popover"
          className="absolute inset-x-0 top-full z-[70] max-h-[68vh] overflow-y-auto p-3 pb-6 sm:p-4 bg-[#110C0A]/98 border-b border-amber-300/25 shadow-[0_24px_60px_rgba(0,0,0,0.85)] backdrop-blur-xl"
        >
          <div className="max-w-4xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Device Family & Exact 6 Profiles */}
            <div className="p-3 rounded-xl bg-[#16100E] border border-amber-200/[0.1] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#FBF4ED]">
                  <Smartphone className="w-3.5 h-3.5 text-amber-400" />
                  <span>انتخاب مدل گوشی و پروفایل سخت‌افزاری</span>
                </span>
                <div className="flex items-center gap-2">
                  {proxyDiskBytes > 0 && (
                    <span dir="ltr" className="text-[10px] font-mono-num text-amber-200/75">
                      کش: {formatBytes(proxyDiskBytes)}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setExpanded(false)}
                    aria-label="بستن تنظیمات"
                    className="lg:hidden px-1.5 py-0.5 rounded bg-white/[0.06] text-amber-100/70 text-[10px] font-bold cursor-pointer"
                  >
                    بستن
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#0E0B0A] border border-amber-200/[0.08]">
                {(["note14", "s24_ultra"] as DeviceFamilyId[]).map((famId) => {
                  const info = DEVICE_FAMILIES[famId];
                  const selected = activeFamily === famId;
                  return (
                    <button
                      key={famId}
                      type="button"
                      onClick={() =>
                        onChangePerformanceProfile(
                          famId === "s24_ultra" ? "s24_balanced" : "balanced"
                        )
                      }
                      className={`py-2 px-2 rounded-md text-center cursor-pointer transition-colors ${
                        selected
                          ? "bg-amber-400 text-[#140D08] font-bold"
                          : "text-amber-100/65 hover:text-[#FBF4ED] hover:bg-white/[0.05]"
                      }`}
                    >
                      <div className="text-[11px] font-extrabold">{info.shortLabel}</div>
                      <div
                        className={`text-[9.5px] mt-0.5 ${
                          selected ? "text-[#140D08]/80" : "text-amber-100/45"
                        }`}
                      >
                        {info.specsSummary}
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {familyProfiles.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangePerformanceProfile(opt.id)}
                    className={`py-2 px-1.5 rounded-lg border text-[10.5px] font-bold cursor-pointer transition-colors ${
                      performanceProfile === opt.id
                        ? "bg-amber-500/20 border-amber-400 text-amber-100"
                        : "bg-[#1A1310] border-amber-200/[0.09] text-amber-100/60 hover:text-[#FBF4ED]"
                    }`}
                  >
                    {opt.shortLabel}
                  </button>
                ))}
              </div>

              <div className="rounded-lg bg-[#1A1310] border border-amber-200/[0.07] p-2.5 space-y-1 text-[10.5px]">
                <div className="font-bold text-amber-200">{activeMeta.label}</div>
                <p className="text-amber-100/75 leading-4">{activeMeta.description}</p>
                <p className="text-amber-100/50 leading-4">{activeMeta.thermalTip}</p>
                <button
                  type="button"
                  onClick={() => {
                    onApplyDevicePreset(performanceProfile);
                    setExpanded(false);
                  }}
                  className="w-full mt-1.5 py-2 rounded-lg bg-gradient-to-l from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-[#140D08] text-[11px] font-black cursor-pointer"
                >
                  اعمال پروکسی ({activeMeta.recommendedProxyResolution}) و خروجی ({activeMeta.defaultExportResolution.toUpperCase()})
                </button>
              </div>
            </div>

            {/* Full ProxyPanel embedded right here */}
            <ProxyPanel
              sourceName={projectName}
              sourceSizeBytes={sourceSizeBytes}
              sourceDurationSec={sourceDurationSec}
              sourceWidth={sourceWidth}
              sourceHeight={sourceHeight}
              isDemoMode={isDemoMode}
              proxySettings={proxySettings}
              proxyRecords={proxyRecords}
              proxyGenerating={proxyGenerating}
              proxyDiskBytes={proxyDiskBytes}
              activeDecoderCount={activeDecoderCount}
              performanceProfile={performanceProfile}
              freeBytes={freeBytes}
              onChangeSettings={onChangeProxySettings}
              onGenerateMainProxy={onGenerateMainProxy}
              onCancelProxy={onCancelProxy}
              onDeleteProxy={onDeleteProxy}
              onClearAllProxies={onClearAllProxies}
              onRelinkOriginal={onRelinkOriginal}
            />
          </div>
        </div>
      )}
    </div>
  );
}
