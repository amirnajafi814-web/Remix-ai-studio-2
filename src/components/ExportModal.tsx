import { useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Cpu,
  Download,
  Film,
  Gauge,
  HardDrive,
  Image as ImageIcon,
  Loader2,
  Scale,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Volume2,
  VolumeX,
  Waves,
  X,
  XCircle,
} from "lucide-react";
import type {
  AspectRatio,
  ExportCapabilities,
  ExportCodec,
  ExportFormat,
  ExportFps,
  ExportMode,
  ExportProgressInfo,
  ExportQuality,
  ExportResolution,
  ExportResultInfo,
  ExportSettings,
  ExportTargetSizeGb,
  OpticalFlowLevel,
  PerformanceProfile,
} from "../types/editor";
import { getProfileMeta, is8kSource, isS24Profile } from "../utils/deviceProfiles";
import {
  AUDIO_BITRATE_OPTIONS_KBPS,
  EXPORT_BITRATE_STEPS_MBPS,
  EXPORT_FPS_STEPS,
  EXPORT_RESOLUTION_STEPS,
  TARGET_SIZE_OPTIONS_GB,
  computeOutputDimensions,
  formatBytes,
  formatEta,
  getRecommendedVideoBitrate,
  getResolutionLabel,
  getResolutionShortHint,
  resolveEffectiveExportBitrates,
  validateStorageForExport,
} from "../utils/exportPlanner";
import { formatTimecode } from "../utils/time";

interface ExportModalProps {
  open: boolean;
  aspectRatio: AspectRatio;
  keptDuration: number;
  sourceSize?: { width: number; height: number } | null;
  sourceFileBytes?: number | null;
  capabilities: ExportCapabilities | null;
  probing: boolean;
  settings: ExportSettings;
  onChangeSettings: (patch: Partial<ExportSettings>) => void;
  exporting: boolean;
  progress: ExportProgressInfo | null;
  result: ExportResultInfo | null;
  error: string | null;
  onClose: () => void;
  onStartExport: () => void;
  onCancelExport: () => void;
  onExportSrt: () => void;
  subtitlesCount: number;
  performanceProfile?: PerformanceProfile;
}

const QUALITY_LABELS: Record<ExportQuality, string> = {
  standard: "استاندارد",
  high: "بالا (پیشنهادی)",
  ultra: "حداکثر کیفیت",
  source_match: "هم‌تراز با فایل اصلی",
  custom: "دستی (تنظیم بیت‌ریت)",
};

interface QuickPresetDef {
  id: string;
  label: string;
  badge: string;
  patch: Partial<ExportSettings>;
}

const QUICK_EXPORT_PRESETS: QuickPresetDef[] = [
  {
    id: "ai_uhd",
    label: "AI UHD حرفه‌ای",
    badge: "4K · 60",
    patch: {
      format: "mp4",
      resolution: "4k",
      fps: 60,
      quality: "ultra",
      aiUltraHd: true,
      opticalFlow: true,
      opticalFlowLevel: "smooth_2x",
      mode: "quality",
    },
  },
  {
    id: "yt_1080_60",
    label: "یوتیوب و ریلز پرو",
    badge: "1080p · 60",
    patch: {
      format: "mp4",
      resolution: "1080p",
      fps: 60,
      quality: "high",
      aiUltraHd: true,
      opticalFlow: false,
      opticalFlowLevel: "off",
      mode: "quality",
    },
  },
  {
    id: "qhd_2k",
    label: "کیفیت شفاف 2K",
    badge: "2K · 60",
    patch: {
      format: "mp4",
      resolution: "2k",
      fps: 60,
      quality: "high",
      aiUltraHd: true,
      opticalFlow: false,
      opticalFlowLevel: "off",
      mode: "quality",
    },
  },
  {
    id: "cinema_8k",
    label: "سینمایی 8K",
    badge: "8K · 60",
    patch: {
      format: "mp4",
      resolution: "8k",
      fps: 60,
      quality: "ultra",
      codec: "hevc",
      aiUltraHd: true,
      opticalFlow: true,
      opticalFlowLevel: "smooth_2x",
      mode: "quality",
    },
  },
  {
    id: "fast_480",
    label: "ارسال سریع کم‌حجم",
    badge: "480p · 30",
    patch: {
      format: "mp4",
      resolution: "480p",
      fps: 30,
      quality: "standard",
      aiUltraHd: false,
      opticalFlow: false,
      opticalFlowLevel: "off",
      mode: "quality",
    },
  },
];

function getFpsHint(fps: ExportFps): string {
  switch (fps) {
    case 24:
      return "حالت سینمایی کلاسیک";
    case 25:
      return "استاندارد پخش PAL";
    case 30:
      return "متعادل و استاندارد";
    case 50:
      return "روان برای ورزش و حرکت";
    case 60:
      return "پخش فوق‌روان برای یوتیوب و گیم";
    case 120:
      return "اسلوموشن و فوق‌نرم حرفه‌ای";
    default:
      return "پخش روان";
  }
}

/**
 * Maps a bitrate in Mbps onto a normalized 0..100 slider position aligned
 * evenly with the visual tick marks (EXPORT_BITRATE_STEPS_MBPS).
 */
function bitrateToSliderNorm(mbps: number, steps: readonly number[]): number {
  if (steps.length < 2) return 0;
  if (mbps <= steps[0]) return 0;
  const last = steps.length - 1;
  if (mbps >= steps[last]) return 100;
  for (let i = 0; i < last; i++) {
    const a = steps[i];
    const b = steps[i + 1];
    if (mbps >= a && mbps <= b) {
      const frac = (mbps - a) / (b - a);
      return ((i + frac) / last) * 100;
    }
  }
  return 0;
}

function sliderNormToBitrate(norm: number, steps: readonly number[]): number {
  if (steps.length < 2) return 2;
  const clamped = Math.max(0, Math.min(100, norm));
  const last = steps.length - 1;
  const scaled = (clamped / 100) * last;
  const idx = Math.min(last - 1, Math.floor(scaled));
  const frac = scaled - idx;
  const raw = steps[idx] + frac * (steps[idx + 1] - steps[idx]);
  return Number((Math.round(raw * 2) / 2).toFixed(1));
}

export function ExportModal({
  open,
  aspectRatio,
  keptDuration,
  sourceSize = null,
  sourceFileBytes = null,
  capabilities,
  probing,
  settings,
  onChangeSettings,
  exporting,
  progress,
  result,
  error,
  onClose,
  onStartExport,
  onCancelExport,
  onExportSrt,
  subtitlesCount,
  performanceProfile = "balanced",
}: ExportModalProps) {
  const [presetMenuOpen, setPresetMenuOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const moreSectionRef = useRef<HTMLDivElement | null>(null);

  if (!open) return null;

  const isGif = settings.format === "gif";
  const profileMeta = getProfileMeta(performanceProfile);
  const srcIs8k = is8kSource(sourceSize?.width, sourceSize?.height);
  const activeCodec: ExportCodec = settings.codec ?? "auto";
  const activeMode: ExportMode = settings.mode ?? "quality";
  const activeTargetGb: ExportTargetSizeGb = settings.targetSizeGb ?? 4;
  const activeAudioKbps = settings.audioBitrateKbps ?? 160;
  const aiUltraHd = Boolean(settings.aiUltraHd);
  const opticalFlow = Boolean(settings.opticalFlow);
  const opticalFlowLevel: OpticalFlowLevel =
    settings.opticalFlowLevel ?? (opticalFlow ? "smooth_2x" : "off");
  const bitrateMode = settings.bitrateMode ?? "vbr";

  const { width, height } = computeOutputDimensions(
    aspectRatio,
    settings.resolution,
    sourceSize
  );

  const effectiveCodecForCalc =
    activeCodec === "hevc" || activeCodec === "vp9" || activeCodec === "av1"
      ? activeCodec
      : "h264";

  const resolvedRates = resolveEffectiveExportBitrates({
    durationSec: keptDuration,
    width,
    height,
    resolution: settings.resolution,
    fps: settings.fps,
    quality: settings.quality,
    codec: activeCodec,
    mode: activeMode,
    targetSizeGb: activeTargetGb,
    customVideoBitrateMbps: settings.customVideoBitrateMbps,
    audioBitrateKbps: activeAudioKbps,
    includeAudio: settings.includeAudio && !isGif,
    sourceSize,
  });

  const videoBitrate = resolvedRates.videoBitrateBps;
  const audioBitrate = resolvedRates.audioBitrateBps;
  // Slightly realistic bump when AI Ultra HD enhancement is toggled on
  const rawEstBytes = isGif
    ? Math.max(
        180_000,
        Math.round(
          Math.min(keptDuration, 12) *
            Math.max(6, Math.min(15, Math.round(settings.fps / 3))) *
            14_500
        )
      )
    : Math.round(resolvedRates.estimatedBytes * (aiUltraHd ? 1.06 : 1));
  const estBytes = rawEstBytes;

  const storageCheck = validateStorageForExport(
    estBytes,
    capabilities?.storageFreeBytes ?? null
  );

  const mp4Supported = Boolean(
    capabilities?.webCodecsVideo || capabilities?.mediaRecorderMp4
  );
  const webmSupported = Boolean(capabilities?.mediaRecorderWebm);
  const hevcAvailable = Boolean(capabilities?.hevcSupported);
  const h264Available = Boolean(capabilities?.h264Supported ?? capabilities?.webCodecsVideo);

  const resMeta = (res: ExportResolution) =>
    capabilities?.resolutions.find((r) => r.resolution === res);

  // Resolution slider position (0..7 covering 240p..8k)
  const rawResIdx = EXPORT_RESOLUTION_STEPS.indexOf(settings.resolution);
  const resSliderIdx = rawResIdx >= 0 ? rawResIdx : 4; // default 1080p visually when "source"
  const resPct = (resSliderIdx / (EXPORT_RESOLUTION_STEPS.length - 1)) * 100;

  // FPS slider position (0..5 covering 24..120)
  const rawFpsIdx = EXPORT_FPS_STEPS.indexOf(settings.fps);
  const fpsSliderIdx = rawFpsIdx >= 0 ? rawFpsIdx : 2;
  const fpsPct = (fpsSliderIdx / (EXPORT_FPS_STEPS.length - 1)) * 100;

  // Bitrate slider — piecewise-linear mapping aligned directly with EXPORT_BITRATE_STEPS_MBPS ticks
  const recommendedMbps = Number(
    (resolvedRates.limits.recommendedBps / 1_000_000).toFixed(1)
  );
  const currentVideoMbps = Number((videoBitrate / 1_000_000).toFixed(1));
  const maxBitrateMbps = settings.resolution === "8k" ? 200 : 150;
  const bitrateSteps =
    maxBitrateMbps === 200
      ? ([2, 5, 10, 20, 50, 100, 200] as const)
      : EXPORT_BITRATE_STEPS_MBPS;
  const bitratePct = bitrateToSliderNorm(currentVideoMbps, bitrateSteps);

  const engineLabel = isGif
    ? "موتور آفلاین GIF89a / LZW"
    : !capabilities
    ? "در حال بررسی..."
    : settings.format === "mp4" && capabilities.webCodecsVideo
    ? `WebCodecs MP4 (${
        capabilities.webCodecsAudioAac
          ? "AAC"
          : capabilities.webCodecsAudioOpus
          ? "Opus"
          : "بدون صدا"
      })`
    : settings.format === "mp4" && capabilities.mediaRecorderMp4
    ? "MediaRecorder MP4 (سازگاری)"
    : "MediaRecorder WebM (جایگزین)";

  const storageRatio =
    capabilities?.storageFreeBytes && capabilities.storageFreeBytes > 0
      ? Math.min(100, (estBytes / capabilities.storageFreeBytes) * 100)
      : 0;

  const activePresetLabel =
    settings.resolution === "4k" && aiUltraHd
      ? "AI UHD"
      : settings.resolution === "8k"
      ? "8K PRO"
      : settings.resolution === "2k"
      ? "2K HD"
      : settings.resolution === "1080p" && settings.fps >= 60
      ? "1080p 60"
      : "پریست";

  const applyRecommendation = () => {
    const patch: Partial<ExportSettings> = {};
    if (resolvedRates.feasibility === "too_high") {
      patch.mode = "quality";
    } else if (resolvedRates.recommendedTargetGb) {
      patch.targetSizeGb = resolvedRates.recommendedTargetGb as ExportTargetSizeGb;
    } else if (resolvedRates.recommendedResolution) {
      patch.resolution = resolvedRates.recommendedResolution;
    }
    if (resolvedRates.recommendedCodec === "hevc" && hevcAvailable) {
      patch.codec = "hevc";
    }
    if (Object.keys(patch).length > 0) {
      onChangeSettings(patch);
    }
  };

  const active8kSupport = resMeta("8k");
  const hardware8kUnavailable =
    Boolean(capabilities) &&
    !active8kSupport?.fps30 &&
    !active8kSupport?.fps60;

  return (
    <div
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-label="تنظیمات خروجی و رندر ویدیو"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm"
    >
      <div className="w-full sm:max-w-[540px] max-h-[94vh] sm:max-h-[90vh] flex flex-col bg-[#0E0B0A] border border-amber-200/[0.14] rounded-t-3xl sm:rounded-2xl shadow-[0_24px_80px_rgba(0,0,0,0.75)] overflow-hidden text-[#FBF4ED]">
        {/* Top Action Bar (Inspired by screenshot: Video | GIF + Preset Dropdown + Export) */}
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 pt-3 pb-2.5 bg-[#150F0D] border-b border-amber-200/[0.1]">
          <div className="flex items-center gap-4">
            <button
              type="button"
              disabled={exporting}
              data-testid="export-tab-video"
              onClick={() => {
                if (isGif) onChangeSettings({ format: "mp4" });
              }}
              className={`relative pb-1.5 text-sm font-extrabold cursor-pointer transition-colors ${
                !isGif ? "text-[#FBF4ED]" : "text-amber-100/45 hover:text-amber-100/75"
              }`}
            >
              ویدیو
              {!isGif && (
                <span className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-gradient-to-l from-amber-400 to-orange-500" />
              )}
            </button>
            <button
              type="button"
              disabled={exporting}
              data-testid="export-tab-gif"
              onClick={() => onChangeSettings({ format: "gif" })}
              className={`relative pb-1.5 text-sm font-extrabold cursor-pointer transition-colors ${
                isGif ? "text-[#FBF4ED]" : "text-amber-100/45 hover:text-amber-100/75"
              }`}
            >
              GIF
              {isGif && (
                <span className="absolute inset-x-0 bottom-0 h-[2.5px] rounded-full bg-gradient-to-l from-amber-400 to-orange-500" />
              )}
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Quick Preset Selector */}
            {!isGif && (
              <div className="relative">
                <button
                  type="button"
                  disabled={exporting}
                  data-testid="export-preset-btn"
                  onClick={() => setPresetMenuOpen((v) => !v)}
                  className="h-8 px-2.5 rounded-lg bg-[#221914] hover:bg-[#2C201A] border border-amber-200/[0.16] text-[11px] font-bold text-amber-200 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap disabled:opacity-40"
                >
                  <Sparkles className="w-3 h-3 text-amber-400" />
                  <span>{activePresetLabel}</span>
                  <ChevronDown className="w-3 h-3 opacity-75" />
                </button>
                {presetMenuOpen && (
                  <div className="absolute left-0 top-9.5 z-30 w-56 rounded-xl bg-[#1C1411] border border-amber-200/[0.18] shadow-2xl p-1.5 space-y-0.5">
                    {QUICK_EXPORT_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          onChangeSettings(preset.patch);
                          setPresetMenuOpen(false);
                        }}
                        className="w-full px-2.5 py-2 rounded-lg hover:bg-amber-500/15 text-right flex items-center justify-between gap-2 text-xs text-[#FBF4ED] cursor-pointer"
                      >
                        <span className="font-semibold">{preset.label}</span>
                        <span
                          dir="ltr"
                          className="font-mono-num text-[10px] text-amber-300/90 bg-amber-500/12 px-1.5 py-0.5 rounded"
                        >
                          {preset.badge}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              disabled={exporting || probing || !storageCheck.ok}
              data-testid="export-header-go-btn"
              onClick={onStartExport}
              className="h-8 px-3.5 rounded-lg bg-gradient-to-l from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-[#140D08] text-xs font-black shadow-[0_4px_16px_rgba(245,158,11,0.3)] cursor-pointer disabled:opacity-40 whitespace-nowrap"
            >
              خروجی
            </button>

            <button
              type="button"
              disabled={exporting}
              onClick={onClose}
              aria-label="بستن پنجره خروجی"
              className="w-8 h-8 rounded-lg text-amber-100/60 hover:text-[#FBF4ED] hover:bg-white/[0.08] flex items-center justify-center cursor-pointer disabled:opacity-40"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto px-3.5 sm:px-4 py-2.5 space-y-2.5">
          {/* Compact Engine Status Strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-1.5 rounded-xl bg-[#16100E] border border-amber-200/[0.09] text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-amber-100/80">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>{probing ? "در حال بررسی توان سخت‌افزار..." : engineLabel}</span>
            </span>
            <span
              dir="ltr"
              className="font-mono-num text-amber-300 font-semibold inline-block"
            >
              {isGif
                ? `GIF · Max 480px · ${Math.min(15, Math.max(6, Math.round(settings.fps / 3)))}fps`
                : `${width}×${height} · ${settings.fps}fps · ${
                    activeCodec === "auto" ? "AUTO" : activeCodec.toUpperCase()
                  }`}
            </span>
          </div>

          {/* Core Controls Sheet */}
          <div className={`space-y-2.5 ${exporting ? "opacity-55 pointer-events-none" : ""}`}>
            {/* 1. AI Ultra HD Toggle Row */}
            {!isGif && (
              <div className="flex items-start justify-between gap-3 p-3 rounded-2xl bg-[#17110E] border border-amber-200/[0.1]">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="text-[13px] font-extrabold text-[#FBF4ED]">
                      AI Ultra HD
                    </span>
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-500/18 text-amber-300 border border-amber-400/25">
                      هوشمند
                    </span>
                  </div>
                  <p className="text-[11px] text-amber-100/55 leading-5">
                    افزایش وضوح میکروکنتراست و شفافیت رنگ ویدیو در رندر نهایی برای نمایش بهتر روی موبایل و مانیتور.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={aiUltraHd}
                  data-testid="export-ai-uhd-toggle"
                  onClick={() => onChangeSettings({ aiUltraHd: !aiUltraHd })}
                  className={`relative shrink-0 w-12 h-7 rounded-full border transition-colors cursor-pointer ${
                    aiUltraHd
                      ? "bg-gradient-to-l from-amber-400 to-orange-500 border-amber-300"
                      : "bg-[#261C17] border-amber-200/20"
                  }`}
                >
                  <span
                    className={`absolute top-0.5 w-5.5 h-5.5 rounded-full bg-[#FBF4ED] shadow transition-all ${
                      aiUltraHd ? "left-0.5" : "right-0.5"
                    }`}
                  />
                </button>
              </div>
            )}

            {/* 2. Resolution Slider (240p → 8K) */}
            <section className="space-y-1.5 p-3 rounded-2xl bg-[#17110E] border border-amber-200/[0.1]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Film className="w-4 h-4 text-amber-400" />
                  <h3 className="text-[13px] font-extrabold text-[#FBF4ED]">
                    کیفیت و وضوح تصویر
                  </h3>
                  <span
                    dir="ltr"
                    className="font-mono-num text-[11px] font-bold text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-md border border-amber-400/25"
                  >
                    {getResolutionLabel(settings.resolution)}
                  </span>
                </div>
                <span className="text-[10.5px] text-amber-100/55 truncate max-w-[230px]">
                  {getResolutionShortHint(settings.resolution)}
                </span>
              </div>

              {/* Custom Amber Track Slider */}
              <div className="relative pt-1 pb-0.5 mx-3" dir="ltr">
                <div className="relative h-2 rounded-full bg-white/[0.1] overflow-hidden">
                  <div
                    style={{ width: `${resPct}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-300 transition-[width] duration-150"
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={EXPORT_RESOLUTION_STEPS.length - 1}
                  step={1}
                  value={resSliderIdx}
                  aria-label="کیفیت ویدیو از 240p تا 8K"
                  data-testid="export-resolution-slider"
                  onChange={(e) => {
                    const nextRes =
                      EXPORT_RESOLUTION_STEPS[Number(e.target.value)] || "1080p";
                    onChangeSettings({ resolution: nextRes });
                  }}
                  className="absolute inset-x-0 top-0 w-full h-5 opacity-0 cursor-pointer z-10"
                />
                {/* Thumb visual */}
                <span
                  style={{ left: `calc(${resPct}% - 9px)` }}
                  className="pointer-events-none absolute top-[0px] w-4.5 h-4.5 rounded-full bg-[#FBF4ED] border-2 border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.65)] transition-[left] duration-150"
                />
              </div>

              {/* Clickable Tick Labels */}
              <div className="grid grid-cols-8 gap-0.5 pt-0.5" dir="ltr">
                {EXPORT_RESOLUTION_STEPS.map((res) => {
                  const active = settings.resolution === res;
                  return (
                    <button
                      key={res}
                      type="button"
                      data-testid={`export-res-tick-${res}`}
                      onClick={() => onChangeSettings({ resolution: res })}
                      className={`font-mono-num text-[10px] sm:text-[10.5px] py-1 rounded-md text-center cursor-pointer transition-colors ${
                        active
                          ? "text-amber-300 font-extrabold bg-amber-500/15"
                          : "text-amber-100/45 hover:text-amber-100/80"
                      }`}
                    >
                      {getResolutionLabel(res)}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[10.5px] text-amber-100/50 pt-0.5 border-t border-white/[0.05]">
                <span>ابعاد واقعی خروجی</span>
                <span dir="ltr" className="font-mono-num text-amber-100/80">
                  {width} × {height} px
                </span>
              </div>
            </section>

            {/* 3. FPS Slider (24 → 120) */}
            <section className="space-y-1.5 p-3 rounded-2xl bg-[#17110E] border border-amber-200/[0.1]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Gauge className="w-4 h-4 text-amber-400" />
                  <h3 className="text-[13px] font-extrabold text-[#FBF4ED]">
                    نرخ فریم (FPS)
                  </h3>
                  <span
                    dir="ltr"
                    className="font-mono-num text-[11px] font-bold text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-md border border-amber-400/25"
                  >
                    {settings.fps} FPS
                  </span>
                </div>
                <span className="text-[10.5px] text-amber-100/55">
                  {getFpsHint(settings.fps)}
                </span>
              </div>

              <div className="relative pt-1 pb-0.5 mx-3" dir="ltr">
                <div className="relative h-2 rounded-full bg-white/[0.1] overflow-hidden">
                  <div
                    style={{ width: `${fpsPct}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-300 transition-[width] duration-150"
                  />
                </div>
                <input
                  type="range"
                  min={0}
                  max={EXPORT_FPS_STEPS.length - 1}
                  step={1}
                  value={fpsSliderIdx}
                  aria-label="نرخ فریم خروجی از 24 تا 120"
                  data-testid="export-fps-slider"
                  onChange={(e) => {
                    const nextFps = EXPORT_FPS_STEPS[Number(e.target.value)] || 30;
                    onChangeSettings({ fps: nextFps });
                  }}
                  className="absolute inset-x-0 top-0 w-full h-5 opacity-0 cursor-pointer z-10"
                />
                <span
                  style={{ left: `calc(${fpsPct}% - 9px)` }}
                  className="pointer-events-none absolute top-[0px] w-4.5 h-4.5 rounded-full bg-[#FBF4ED] border-2 border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.65)] transition-[left] duration-150"
                />
              </div>

              <div className="grid grid-cols-6 gap-1 pt-0.5" dir="ltr">
                {EXPORT_FPS_STEPS.map((fps) => {
                  const active = settings.fps === fps;
                  return (
                    <button
                      key={fps}
                      type="button"
                      data-testid={`export-fps-tick-${fps}`}
                      onClick={() => onChangeSettings({ fps })}
                      className={`font-mono-num text-[10.5px] py-1 rounded-md text-center cursor-pointer transition-colors ${
                        active
                          ? "text-amber-300 font-extrabold bg-amber-500/15"
                          : "text-amber-100/45 hover:text-amber-100/80"
                      }`}
                    >
                      {fps}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* 4. Optical Flow / Smooth Frame-Rate Interpolation */}
            {!isGif && (
              <div className="p-3 rounded-2xl bg-[#17110E] border border-amber-200/[0.1] space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Waves className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="text-[13px] font-extrabold text-[#FBF4ED]">
                        فریم‌ریت نرم (Optical Flow)
                      </span>
                    </div>
                    <p className="text-[11px] text-amber-100/55 leading-5">
                      ترکیب هوشمند فریم‌های مجاور برای پخش نرم‌تر، مخصوص صحنه‌های سریع و اسلوموشن.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={opticalFlow}
                    data-testid="export-optical-flow-toggle"
                    onClick={() =>
                      onChangeSettings({
                        opticalFlow: !opticalFlow,
                        opticalFlowLevel: !opticalFlow ? "smooth_2x" : "off",
                      })
                    }
                    className={`relative shrink-0 w-12 h-7 rounded-full border transition-colors cursor-pointer ${
                      opticalFlow
                        ? "bg-gradient-to-l from-amber-400 to-orange-500 border-amber-300"
                        : "bg-[#261C17] border-amber-200/20"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 w-5.5 h-5.5 rounded-full bg-[#FBF4ED] shadow transition-all ${
                        opticalFlow ? "left-0.5" : "right-0.5"
                      }`}
                    />
                  </button>
                </div>

                {opticalFlow && (
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    {(
                      [
                        { id: "smooth_2x" as OpticalFlowLevel, label: "نرم ۲× (پیشنهادی)" },
                        { id: "ultra_4x" as OpticalFlowLevel, label: "فوق‌نرم ۴× (سینمایی)" },
                      ]
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onChangeSettings({
                            opticalFlow: true,
                            opticalFlowLevel: opt.id,
                          })
                        }
                        className={`py-1.5 px-2 rounded-xl border text-[11px] font-bold cursor-pointer transition-colors ${
                          opticalFlowLevel === opt.id
                            ? "bg-amber-500/20 border-amber-400 text-amber-200"
                            : "bg-[#120D0B] border-white/[0.08] text-amber-100/60 hover:border-amber-200/30"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 5. Bitrate (Mbps) Slider */}
            {!isGif && (
              <section className="space-y-1.5 p-3 rounded-2xl bg-[#17110E] border border-amber-200/[0.1]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <SlidersHorizontal className="w-4 h-4 text-amber-400" />
                    <h3 className="text-[13px] font-extrabold text-[#FBF4ED]">
                      بیت‌ریت (Mbps)
                    </h3>
                    <span
                      dir="ltr"
                      className="font-mono-num text-[11px] font-bold text-amber-300 bg-amber-500/15 px-2 py-0.5 rounded-md border border-amber-400/25"
                    >
                      {currentVideoMbps.toFixed(1)} Mbps
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onChangeSettings({
                        mode: "quality",
                        quality: "custom",
                        customVideoBitrateMbps: recommendedMbps,
                      })
                    }
                    className="text-[10.5px] font-semibold text-amber-200/80 hover:text-amber-300 cursor-pointer underline decoration-amber-400/40 underline-offset-4"
                  >
                    پیشنهادی برای این ویدیو (
                    <span dir="ltr" className="font-mono-num inline-block">
                      {recommendedMbps}
                    </span>
                    )
                  </button>
                </div>

                <div className="relative pt-1 pb-0.5 mx-3" dir="ltr">
                  <div className="relative h-2 rounded-full bg-white/[0.1] overflow-hidden">
                    <div
                      style={{ width: `${Math.min(100, Math.max(0, bitratePct))}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-orange-500 via-amber-400 to-yellow-300 transition-[width] duration-75"
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={0.2}
                    value={bitratePct}
                    aria-label="تنظیم بیت‌ریت ویدیو بر حسب Mbps"
                    data-testid="export-bitrate-slider"
                    onChange={(e) => {
                      const nextMbps = sliderNormToBitrate(
                        Number(e.target.value),
                        bitrateSteps
                      );
                      onChangeSettings({
                        mode: "quality",
                        quality: "custom",
                        customVideoBitrateMbps: nextMbps,
                      });
                    }}
                    className="absolute inset-x-0 top-0 w-full h-5 opacity-0 cursor-pointer z-10"
                  />
                  <span
                    style={{
                      left: `calc(${Math.min(100, Math.max(0, bitratePct))}% - 9px)`,
                    }}
                    className="pointer-events-none absolute top-[0px] w-4.5 h-4.5 rounded-full bg-[#FBF4ED] border-2 border-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.65)] transition-[left] duration-75"
                  />
                </div>

                <div className="grid grid-cols-7 gap-0.5 pt-0.5" dir="ltr">
                  {bitrateSteps.map((mbps) => {
                    const active = Math.abs(currentVideoMbps - mbps) <= Math.max(0.8, mbps * 0.08);
                    return (
                      <button
                        key={mbps}
                        type="button"
                        onClick={() =>
                          onChangeSettings({
                            mode: "quality",
                            quality: "custom",
                            customVideoBitrateMbps: mbps,
                          })
                        }
                        className={`font-mono-num text-[10px] py-1 rounded-md text-center cursor-pointer transition-colors ${
                          active
                            ? "text-amber-300 font-extrabold bg-amber-500/15"
                            : "text-amber-100/45 hover:text-amber-100/80"
                        }`}
                      >
                        {mbps}
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* GIF Info Box */}
            {isGif && (
              <div className="p-3.5 rounded-2xl bg-[#17110E] border border-amber-200/[0.1] space-y-2 text-xs text-amber-100/75 leading-6">
                <div className="flex items-center gap-2 font-bold text-amber-300">
                  <ImageIcon className="w-4 h-4" />
                  <span>خروجی انیمیشن GIF واقعی (آفلاین)</span>
                </div>
                <p className="text-[11px] text-amber-100/60">
                  برای سبک‌بودن و پخش سریع در تلگرام، واتساپ و شبکه‌های اجتماعی، عرض GIF حداکثر ۴۸۰ پیکسل و مدت آن حداکثر ۱۲ ثانیه با فشرده‌سازی LZW ساخته می‌شود.
                </p>
              </div>
            )}

            {/* Estimated File Size Strip */}
            <div className="text-center py-2.5 px-3 rounded-2xl bg-[#150F0D] border border-amber-200/[0.08] space-y-2">
              <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-xs">
                <span className="text-amber-100/60">حجم تخمینی فایل:</span>
                <span
                  dir="ltr"
                  className="font-mono-num font-black text-amber-300 text-sm inline-block"
                >
                  ~{formatBytes(estBytes)}
                </span>
                <span className="text-amber-100/25">·</span>
                <span className="text-amber-100/60">مدت:</span>
                <span
                  dir="ltr"
                  className="font-mono-num font-bold text-emerald-400 inline-block"
                >
                  {formatTimecode(isGif ? Math.min(keptDuration, 12) : keptDuration)}
                </span>
              </div>

              {capabilities?.storageFreeBytes != null && (
                <div className="space-y-1">
                  <div className="w-full h-1.5 rounded-full bg-white/[0.08] overflow-hidden">
                    <div
                      style={{ width: `${Math.max(2, storageRatio)}%` }}
                      className={`h-full transition-[width] ${
                        !storageCheck.ok
                          ? "bg-red-500"
                          : storageRatio > 50
                          ? "bg-amber-400"
                          : "bg-emerald-500"
                      }`}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-amber-100/45">
                    <span className="inline-flex items-center gap-1">
                      <HardDrive className="w-3 h-3" />
                      فضای آزاد دستگاه
                    </span>
                    <span dir="ltr" className="font-mono-num inline-block">
                      {formatBytes(capabilities.storageFreeBytes)}
                    </span>
                  </div>
                </div>
              )}
            </div>

            {/* More Export Settings Banner / Accordion (Matches Screenshot Bottom Card) */}
            {!isGif && (
              <div
                ref={moreSectionRef}
                className="rounded-2xl overflow-hidden border border-amber-300/20 bg-gradient-to-l from-[#2A1810] via-[#1C1411] to-[#17110E]"
              >
                <button
                  type="button"
                  data-testid="export-more-settings-toggle"
                  onClick={() => {
                    setMoreOpen((v) => {
                      const next = !v;
                      if (next) {
                        window.setTimeout(() => {
                          moreSectionRef.current?.scrollIntoView({
                            behavior: "smooth",
                            block: "nearest",
                          });
                        }, 60);
                      }
                      return next;
                    });
                  }}
                  className="w-full px-4 py-3 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-xl bg-amber-500/18 border border-amber-400/30 flex items-center justify-center text-amber-300">
                      <Cpu className="w-4 h-4" />
                    </span>
                    <div className="text-right">
                      <div className="text-[13px] font-extrabold text-[#FBF4ED]">
                        تنظیمات پیشرفته خروجی
                      </div>
                      <div className="text-[10.5px] text-amber-100/55">
                        کدک، کانتینر، VBR/CBR، حجم هدف و بیت‌ریت صدا
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="hidden sm:inline-flex text-[10px] font-mono-num font-bold text-amber-200 bg-black/30 px-2 py-1 rounded-md border border-amber-200/15">
                      {settings.format.toUpperCase()} ·{" "}
                      {effectiveCodecForCalc.toUpperCase()} ·{" "}
                      {bitrateMode.toUpperCase()}
                    </span>
                    {moreOpen ? (
                      <ChevronUp className="w-4 h-4 text-amber-300" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-amber-300" />
                    )}
                  </div>
                </button>

                {moreOpen && (
                  <div className="px-4 pb-4 pt-2 border-t border-amber-200/[0.1] space-y-3 bg-[#120D0B]/80">
                    {/* Container & Audio */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-amber-100/60">
                          فرمت کانتینر
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(["mp4", "webm"] as ExportFormat[]).map((fmt) => {
                            const supported = fmt === "mp4" ? mp4Supported : webmSupported;
                            const active = settings.format === fmt;
                            return (
                              <button
                                key={fmt}
                                type="button"
                                disabled={Boolean(capabilities && !supported)}
                                onClick={() => onChangeSettings({ format: fmt })}
                                className={`py-2 text-xs font-bold rounded-xl border cursor-pointer disabled:opacity-35 ${
                                  active
                                    ? "bg-amber-400 text-[#140D08] border-amber-300"
                                    : "bg-[#1A1310] border-white/[0.08] text-amber-100/75"
                                }`}
                              >
                                {fmt.toUpperCase()}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-amber-100/60">
                          صدا و میکس
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            onChangeSettings({ includeAudio: !settings.includeAudio })
                          }
                          className={`w-full py-2 px-2 inline-flex items-center justify-center gap-1.5 text-xs font-bold rounded-xl border cursor-pointer ${
                            settings.includeAudio
                              ? "bg-emerald-500/18 border-emerald-500/40 text-emerald-200"
                              : "bg-[#1A1310] border-white/[0.08] text-amber-100/50"
                          }`}
                        >
                          {settings.includeAudio ? (
                            <>
                              <Volume2 className="w-3.5 h-3.5" />
                              فعال
                            </>
                          ) : (
                            <>
                              <VolumeX className="w-3.5 h-3.5" />
                              بی‌صدا
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Codec Selector */}
                    {settings.format === "mp4" && (
                      <div className="space-y-1">
                        <label className="block text-[11px] font-semibold text-amber-100/60">
                          کدک ویدیو
                        </label>
                        <div className="grid grid-cols-5 gap-1">
                          {(
                            [
                              { id: "auto" as ExportCodec, label: "AUTO", ok: true },
                              {
                                id: "h264" as ExportCodec,
                                label: "H.264",
                                ok: !capabilities || h264Available,
                              },
                              {
                                id: "hevc" as ExportCodec,
                                label: "H.265",
                                ok: !capabilities || hevcAvailable,
                              },
                              { id: "vp9" as ExportCodec, label: "VP9", ok: true },
                              { id: "av1" as ExportCodec, label: "AV1", ok: true },
                            ]
                          ).map((c) => {
                            const active = activeCodec === c.id;
                            return (
                              <button
                                key={c.id}
                                type="button"
                                disabled={!c.ok}
                                onClick={() => onChangeSettings({ codec: c.id })}
                                className={`py-1.5 text-[10.5px] font-mono-num font-bold rounded-lg border cursor-pointer disabled:opacity-35 ${
                                  active
                                    ? "bg-amber-500/22 border-amber-400 text-amber-200"
                                    : "bg-[#1A1310] border-white/[0.08] text-amber-100/65"
                                }`}
                              >
                                {c.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Quality Profile, Bitrate Mode, Audio Bitrate */}
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      <div className="space-y-1">
                        <label className="block text-[10.5px] text-amber-100/55">
                          پروفیل کیفیت
                        </label>
                        <select
                          value={settings.quality}
                          onChange={(e) => {
                            const nextQ = e.target.value as ExportQuality;
                            if (nextQ === "custom") {
                              const rec = getRecommendedVideoBitrate(
                                settings.resolution,
                                settings.fps,
                                "high",
                                sourceSize,
                                effectiveCodecForCalc
                              );
                              onChangeSettings({
                                quality: "custom",
                                customVideoBitrateMbps: Number(
                                  (rec / 1_000_000).toFixed(1)
                                ),
                              });
                            } else {
                              onChangeSettings({ quality: nextQ });
                            }
                          }}
                          className="w-full h-9 px-2 text-[11px] bg-[#1A1310] border border-white/[0.1] rounded-lg text-[#FBF4ED] focus:outline-none focus:border-amber-400"
                        >
                          {(Object.keys(QUALITY_LABELS) as ExportQuality[]).map((q) => (
                            <option key={q} value={q}>
                              {QUALITY_LABELS[q]}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[10.5px] text-amber-100/55">
                          حالت بیت‌ریت
                        </label>
                        <div className="grid grid-cols-2 gap-1 h-9">
                          {(["vbr", "cbr"] as const).map((bm) => (
                            <button
                              key={bm}
                              type="button"
                              onClick={() => onChangeSettings({ bitrateMode: bm })}
                              className={`text-[11px] font-mono-num font-bold rounded-lg border cursor-pointer ${
                                bitrateMode === bm
                                  ? "bg-amber-500/20 border-amber-400 text-amber-200"
                                  : "bg-[#1A1310] border-white/[0.08] text-amber-100/60"
                              }`}
                            >
                              {bm.toUpperCase()}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1 col-span-2 sm:col-span-1">
                        <label className="block text-[10.5px] text-amber-100/55">
                          بیت‌ریت صدا
                        </label>
                        <select
                          value={activeAudioKbps}
                          disabled={!settings.includeAudio}
                          onChange={(e) =>
                            onChangeSettings({
                              audioBitrateKbps: Number(e.target.value),
                            })
                          }
                          className="w-full h-9 px-2 text-[11px] bg-[#1A1310] border border-white/[0.1] rounded-lg text-[#FBF4ED] focus:outline-none focus:border-amber-400 disabled:opacity-40"
                        >
                          {AUDIO_BITRATE_OPTIONS_KBPS.map((kbps) => (
                            <option key={kbps} value={kbps}>
                              {`\u2066${kbps} kbps\u2069`}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Source Resolution Shortcut & Target File Size Mode */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/[0.06]">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            onChangeSettings({
                              mode: activeMode === "quality" ? "target_size" : "quality",
                            })
                          }
                          className={`px-2.5 py-1.5 rounded-lg border text-[10.5px] font-bold inline-flex items-center gap-1 cursor-pointer ${
                            activeMode === "target_size"
                              ? "bg-amber-500/20 border-amber-400 text-amber-200"
                              : "bg-[#1A1310] border-white/[0.08] text-amber-100/65"
                          }`}
                        >
                          <Scale className="w-3.5 h-3.5" />
                          {activeMode === "target_size" ? "حالت حجم هدف فعال" : "تنظیم بر اساس حجم هدف"}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => onChangeSettings({ resolution: "source" })}
                        className={`px-2.5 py-1.5 rounded-lg border text-[10.5px] font-bold cursor-pointer ${
                          settings.resolution === "source"
                            ? "bg-amber-500/20 border-amber-400 text-amber-200"
                            : "bg-[#1A1310] border-white/[0.08] text-amber-100/65"
                        }`}
                      >
                        هم‌تراز با ابعاد اصلی
                      </button>
                    </div>

                    {activeMode === "target_size" && (
                      <div className="grid grid-cols-6 gap-1.5">
                        {TARGET_SIZE_OPTIONS_GB.map((gb) => (
                          <button
                            key={gb}
                            type="button"
                            onClick={() => onChangeSettings({ targetSizeGb: gb })}
                            className={`py-1.5 font-mono-num text-[11px] font-bold rounded-lg border cursor-pointer ${
                              activeTargetGb === gb
                                ? "bg-amber-400 text-[#140D08] border-amber-300"
                                : "bg-[#1A1310] border-white/[0.08] text-amber-100/70"
                            }`}
                          >
                            {gb}G
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Smart Warnings / Advisories */}
          {!isGif && resolvedRates.warning && (
            <div
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 text-[11px] leading-5 rounded-xl border ${
                resolvedRates.feasibility === "too_low"
                  ? "text-red-200 bg-red-500/12 border-red-500/30"
                  : "text-amber-200 bg-amber-500/10 border-amber-500/25"
              }`}
            >
              <div className="flex items-start gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{resolvedRates.warning}</span>
              </div>
              {(resolvedRates.feasibility === "too_high" ||
                resolvedRates.recommendedTargetGb ||
                resolvedRates.recommendedResolution ||
                (resolvedRates.recommendedCodec === "hevc" && hevcAvailable)) &&
                !exporting && (
                  <button
                    type="button"
                    onClick={applyRecommendation}
                    className="px-2.5 py-1.5 text-[10.5px] font-bold bg-amber-400 hover:bg-amber-300 text-[#140D08] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    اعمال پیشنهاد
                  </button>
                )}
            </div>
          )}

          {!isGif && (settings.resolution === "8k" || settings.fps === 120) && (
            <div className="flex items-start gap-2 p-2.5 text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/25 rounded-xl leading-5">
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
              <span>
                رندر {getResolutionLabel(settings.resolution)} با {settings.fps} FPS فشار زیادی به رم و گرافیک می‌آورد.
                {hardware8kUnavailable && settings.resolution === "8k"
                  ? " رمزگذار سخت‌افزاری 8K روی این مرورگر شناسایی نشد؛ برای رندر مطمئن‌تر روی 4K یا 2K بگذار."
                  : isS24Profile(performanceProfile) || srcIs8k
                  ? ` حالت ${profileMeta.label} فعال است؛ کدک H.265 پیشنهاد می‌شود.`
                  : ""}
              </span>
            </div>
          )}

          {storageCheck.warning && (
            <div
              className={`flex items-start gap-2 p-2.5 text-[11px] rounded-xl border ${
                storageCheck.ok
                  ? "text-amber-200 bg-amber-500/10 border-amber-500/25"
                  : "text-red-200 bg-red-500/12 border-red-500/30"
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
              <span>{storageCheck.warning}</span>
            </div>
          )}

          {/* Live Progress */}
          {exporting && progress && (
            <div className="space-y-2 p-3.5 rounded-2xl bg-[#150F0D] border border-amber-400/35">
              <div className="flex items-center justify-between text-xs gap-2">
                <span className="inline-flex items-center gap-1.5 text-amber-300 truncate">
                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  {progress.message}
                </span>
                <span dir="ltr" className="font-mono-num text-[#FBF4ED] shrink-0 font-bold">
                  {Math.round(progress.percent)}%
                </span>
              </div>
              <div className="w-full h-2 bg-white/[0.08] rounded-full overflow-hidden">
                <div
                  style={{ width: `${Math.min(100, Math.max(2, progress.percent))}%` }}
                  className="h-full bg-gradient-to-l from-amber-300 to-orange-500 transition-[width] duration-150"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-amber-100/60">
                <span>
                  فریم{" "}
                  <span dir="ltr" className="font-mono-num inline-block">
                    {progress.renderedFrames} / {progress.totalFrames}
                  </span>
                </span>
                <span dir="ltr" className="font-mono-num inline-block">
                  {progress.speedFps ? `${progress.speedFps.toFixed(1)} fps` : "--"}
                  {typeof progress.bytesWritten === "number" && progress.bytesWritten > 0
                    ? ` · ${formatBytes(progress.bytesWritten)}`
                    : ""}
                </span>
                <span>
                  {progress.etaSec !== null && progress.etaSec >= 0 ? (
                    <>
                      باقیمانده:{" "}
                      <span dir="ltr" className="font-mono-num inline-block">
                        ~{formatEta(progress.etaSec)}
                      </span>
                    </>
                  ) : (
                    <>
                      گذشته:{" "}
                      <span dir="ltr" className="font-mono-num inline-block">
                        {formatEta(progress.elapsedSec)}
                      </span>
                    </>
                  )}
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2 p-3 text-xs text-red-200 bg-red-500/12 border border-red-500/30 rounded-xl">
              <XCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          {/* Completed Export Preview */}
          {result && !exporting && (
            <div className="space-y-3 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30">
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 text-xs text-emerald-200 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="font-bold truncate">{result.verificationNote}</div>
                    <div
                      dir="ltr"
                      className="text-[10px] text-emerald-300/80 font-mono-num inline-block"
                    >
                      {result.format.toUpperCase()} · {result.width}×{result.height} ·{" "}
                      {result.fps}fps · {formatBytes(result.sizeBytes)}
                    </div>
                  </div>
                </div>
                <a
                  href={result.url}
                  download={result.filename}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-extrabold bg-emerald-500 hover:bg-emerald-400 text-[#0B0D11] rounded-xl whitespace-nowrap shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  دانلود
                </a>
              </div>

              {result.warning && (
                <p className="text-[11px] text-amber-200 bg-amber-500/10 border border-amber-500/20 rounded-lg px-2.5 py-1.5">
                  {result.warning}
                </p>
              )}

              {result.format === "gif" ? (
                <img
                  src={result.url}
                  alt="پیش‌نمایش GIF خروجی"
                  className="w-full max-h-52 object-contain rounded-xl bg-black border border-white/[0.1]"
                />
              ) : (
                <video
                  src={result.url}
                  controls
                  playsInline
                  className="w-full max-h-48 rounded-xl bg-black border border-white/[0.1]"
                />
              )}
            </div>
          )}
        </div>

        {/* Sticky Bottom Actions */}
        <div className="shrink-0 flex items-center gap-2 px-4 py-3 bg-[#150F0D] border-t border-amber-200/[0.1]">
          {exporting ? (
            <button
              type="button"
              onClick={onCancelExport}
              className="flex-1 inline-flex items-center justify-center gap-2 h-11 px-4 text-xs font-extrabold bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 text-red-200 rounded-xl cursor-pointer"
            >
              <XCircle className="w-4 h-4" />
              لغو رندر
            </button>
          ) : (
            <button
              type="button"
              disabled={probing || !storageCheck.ok}
              onClick={onStartExport}
              className="flex-1 inline-flex items-center justify-center gap-2 h-11 px-4 text-xs font-black bg-gradient-to-l from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 disabled:opacity-45 text-[#140D08] rounded-xl cursor-pointer shadow-[0_6px_22px_rgba(245,158,11,0.28)]"
            >
              <Download className="w-4 h-4" />
              {result
                ? `رندر دوباره ${settings.format.toUpperCase()}`
                : `شروع رندر واقعی ${settings.format.toUpperCase()}`}
            </button>
          )}

          {subtitlesCount > 0 && !isGif && (
            <button
              type="button"
              disabled={exporting}
              onClick={onExportSrt}
              className="h-11 px-3.5 text-xs font-bold bg-white/[0.08] hover:bg-white/[0.14] text-amber-100 rounded-xl cursor-pointer whitespace-nowrap disabled:opacity-40"
            >
              SRT
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
