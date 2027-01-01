import { useEffect, useRef, useState } from "react";
import {
  Check,
  CheckCheck,
  Copy,
  Download,
  Flame,
  Layers,
  Loader2,
  Play,
  Repeat2,
  Scissors,
  Sparkles,
  Square,
  Upload,
  X,
} from "lucide-react";
import type {
  ChannelModeId,
  ShortsCandidate,
  TextOverlay,
  TextStyleId,
  VideoSegment,
} from "../types/editor";
import {
  getShortsStyleLabel,
  normalizeShortsCandidate,
  trimShortsCandidate,
} from "../utils/shortsPlanner";
import { postAiJson } from "../utils/aiClient";
import { buildOfflineShortsCandidates, isOfflineOrQuotaError } from "../utils/offlineAiEngine";
import { loadWorkspaceDraft, patchWorkspaceDraft } from "../utils/workspaceAutosave";
import { formatTime } from "../utils/time";

type ShortsPlatformId = "youtube_shorts" | "instagram_reels" | "tiktok" | "motion_short";
type CropFocusPreset = "center" | "top_face" | "left" | "right";

const SHORTS_PLATFORMS: Array<{ id: ShortsPlatformId; label: string; min: number; max: number }> = [
  { id: "youtube_shorts", label: "یوتیوب شورتز", min: 20, max: 58 },
  { id: "instagram_reels", label: "ریلز اینستاگرام", min: 15, max: 45 },
  { id: "tiktok", label: "تیک‌تاک", min: 15, max: 55 },
  { id: "motion_short", label: "موشن شورت", min: 10, max: 35 },
];

const CAPTION_STYLES: Array<{ id: TextStyleId; label: string }> = [
  { id: "bold_pop", label: "پانچ درشت" },
  { id: "subtitle", label: "زیرنویس تمیز" },
  { id: "neon_glow", label: "نئون" },
  { id: "meme_top", label: "میم بالا" },
];

const CROP_PRESETS: Array<{ id: CropFocusPreset; label: string; x: number; y: number }> = [
  { id: "center", label: "مرکز", x: 0.5, y: 0.5 },
  { id: "top_face", label: "چهره بالا", x: 0.5, y: 0.3 },
  { id: "right", label: "راست", x: 0.68, y: 0.45 },
  { id: "left", label: "چپ", x: 0.32, y: 0.45 },
];

type HookStrategyId = "pattern_interrupt" | "open_loop" | "contrast_shock" | "number_result" | "story_twist";

const HOOK_STRATEGIES: Array<{ id: HookStrategyId; label: string; hint: string; opener: string }> = [
  {
    id: "pattern_interrupt",
    label: "توقف‌دهنده ۳ ثانیه",
    hint: "شروع سریع و غیرمنتظره قبل از رد کردن ویدیو",
    opener: "این اشتباه رو همین الان قطع کن!",
  },
  {
    id: "open_loop",
    label: "حلقه باز کنجکاوی",
    hint: "طرح یک راز که جوابش در پایان مشخص می‌شود",
    opener: "تا آخر ببین چه اتفاق عجیبی افتاد...",
  },
  {
    id: "contrast_shock",
    label: "تضاد و شوک",
    hint: "مقایسه دو نتیجه کاملاً برعکس برای میخکوب کردن",
    opener: "فکر می‌کردم خراب میشه، ولی نتیجه باورنکردنی شد!",
  },
  {
    id: "number_result",
    label: "عدد و نتیجه سریع",
    hint: "وعده شفاف با زمان یا عدد دقیق",
    opener: "۳ نکته طلایی که همه نادیده می‌گیرند:",
  },
  {
    id: "story_twist",
    label: "داستان و تعلیق",
    hint: "روایت کوتاه با یک چرخش غافلگیرکننده در اوج",
    opener: "هیچ‌کس فکر نمی‌کرد ثانیه آخر اینطوری بشه...",
  },
];

interface AiShortsPanelProps {
  duration: number;
  channelMode: ChannelModeId;
  segments: VideoSegment[];
  textOverlays: TextOverlay[];
  injectedHookText: string | null;
  onClearInjectedHook: () => void;
  candidates: ShortsCandidate[];
  onCandidatesChange: (next: ShortsCandidate[]) => void;
  onPreviewRange: (start: number, end: number) => void;
  onTransferShortToTimeline: (candidate: ShortsCandidate) => void;
  onExportShort: (candidate: ShortsCandidate) => void;
  onUploadVideoFile?: () => void;
  captureKeyframes?: () => Promise<Array<{ time: number; dataUrl: string }>>;
}

export function AiShortsPanel({
  duration,
  channelMode,
  segments,
  textOverlays,
  injectedHookText,
  onClearInjectedHook,
  candidates,
  onCandidatesChange,
  onPreviewRange,
  onTransferShortToTimeline,
  onExportShort,
  onUploadVideoFile,
  captureKeyframes,
}: AiShortsPanelProps) {
  const savedDraft = loadWorkspaceDraft().shorts;
  const [count, setCount] = useState<number>(() => savedDraft?.count ?? 4);
  const [minDur, setMinDur] = useState<number>(() => savedDraft?.minDur ?? 15);
  const [maxDur, setMaxDur] = useState<number>(() => savedDraft?.maxDur ?? 50);
  const [platform, setPlatform] = useState<ShortsPlatformId>(() => {
    const p = savedDraft?.platform;
    if (p === "youtube_shorts" || p === "instagram_reels" || p === "tiktok" || p === "motion_short") {
      return p;
    }
    return "youtube_shorts";
  });
  const [captionStyle, setCaptionStyle] = useState<TextStyleId>(() => {
    const s = savedDraft?.captionStyle;
    if (s === "bold_pop" || s === "subtitle" || s === "neon_glow" || s === "meme_top") return s;
    return "bold_pop";
  });
  const [cropFocusPreset, setCropFocusPreset] = useState<CropFocusPreset>(() => {
    const c = savedDraft?.cropFocusPreset;
    if (c === "center" || c === "top_face" || c === "left" || c === "right") return c;
    return "center";
  });
  const [ideaTopic, setIdeaTopic] = useState("");
  const [hookStrategy, setHookStrategy] = useState<HookStrategyId>("pattern_interrupt");
  const [autoLoop, setAutoLoop] = useState<boolean>(() => savedDraft?.autoLoop ?? true);
  const [includeCta, setIncludeCta] = useState<boolean>(() => savedDraft?.includeCta ?? true);
  const [customPrompt, setCustomPrompt] = useState(() => savedDraft?.customPrompt || "");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    patchWorkspaceDraft({
      shorts: {
        customPrompt,
        count,
        minDur,
        maxDur,
        platform,
        captionStyle,
        cropFocusPreset,
        autoLoop,
        includeCta,
      },
    });
  }, [customPrompt, count, minDur, maxDur, platform, captionStyle, cropFocusPreset, autoLoop, includeCta]);

  const safeDur = Math.max(5, duration);
  const activeCrop = CROP_PRESETS.find((c) => c.id === cropFocusPreset) || CROP_PRESETS[0];
  const activePlatformMeta = SHORTS_PLATFORMS.find((p) => p.id === platform) || SHORTS_PLATFORMS[0];

  const applyEnhancementsToCandidate = (cand: ShortsCandidate): ShortsCandidate => {
    const enhancedCaptions = cand.captions.map((cap) => ({ ...cap, style: captionStyle }));
    if (includeCta && !enhancedCaptions.some((c) => c.text.includes("سابسکرایب") || c.text.includes("فالو"))) {
      enhancedCaptions.push({
        timeOffset: Math.max(0, Number((cand.targetDuration - 2.6).toFixed(2))),
        duration: 2.5,
        text:
          platform === "instagram_reels"
            ? "اگه خوشت اومد سیو و فالو کن!"
            : "برای پارت بعدی لایک و سابسکرایب کن!",
        style: captionStyle,
      });
    }
    return {
      ...cand,
      cropFocusX: activeCrop.x,
      cropFocusY: activeCrop.y,
      captions: enhancedCaptions,
    };
  };

  const activeHookMeta = HOOK_STRATEGIES.find((h) => h.id === hookStrategy) || HOOK_STRATEGIES[0];

  const handleGenerate = async () => {
    if (abortRef.current) abortRef.current.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setLoading(true);
    setError(null);
    setSummary(null);

    try {
      const keyframes = captureKeyframes ? await captureKeyframes().catch(() => []) : [];
      const enrichedPrompt = [
        ideaTopic.trim() ? `ایده و موضوع اصلی شورت: ${ideaTopic.trim()}.` : "",
        `تکنیک قلاب ۳ ثانیه اول: ${activeHookMeta.label} (${activeHookMeta.hint}).`,
        customPrompt.trim(),
        `پلتفرم هدف: ${activePlatformMeta.label}.`,
        autoLoop ? "پایان شورت طوری بسته شود که با شروعش لوپ جذاب بسازد." : "",
        includeCta ? "در ۲.۵ ثانیه آخر یک دعوت به اقدام کوتاه و طبیعی اضافه کن." : "",
      ]
        .filter(Boolean)
        .join(" ");

      const data = await postAiJson<{
        summary?: string;
        shorts?: Partial<ShortsCandidate>[];
      }>(
        "/api/ai-shorts",
        {
          duration: safeDur,
          channelMode,
          count,
          minDurationSec: minDur,
          maxDurationSec: maxDur,
          customPrompt: enrichedPrompt,
          preferredHook: injectedHookText || "",
          segments: segments.map((s) => ({
            start: s.start,
            end: s.end,
            label: s.label,
            category: s.category,
            keep: s.keep,
          })),
          subtitles: textOverlays.map((t) => ({
            start: t.start,
            end: t.end,
            text: t.text,
          })),
          keyframes,
        },
        { signal: ctrl.signal, contextLabel: "شورتز ساز" }
      );
      const list = Array.isArray(data?.shorts)
        ? data.shorts.map((raw: Partial<ShortsCandidate>, i: number) =>
            applyEnhancementsToCandidate(
              normalizeShortsCandidate(raw, safeDur, i, Math.min(minDur, safeDur), Math.min(maxDur, safeDur))
            )
          )
        : [];
      if (list.length === 0) {
        setError("مدل هوش مصنوعی ایده‌ای برنگرداند. دوباره امتحان کنید یا توضیح بیشتری بدهید.");
        return;
      }
      onCandidatesChange(list);
      setSummary(String(data?.summary || `${list.length} ایده شورت برای ${activePlatformMeta.label} آماده شد.`));
      setExpandedId(list[0].id);
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === "AbortError") {
        setError("تحلیل شورتز توسط کاربر متوقف شد.");
      } else if (isOfflineOrQuotaError(err)) {
        const offlineList = buildOfflineShortsCandidates({
          duration: safeDur,
          count,
          minDur,
          maxDur,
          segments,
        }).map((cand, idx) =>
          applyEnhancementsToCandidate({
            ...cand,
            title: ideaTopic.trim()
              ? `${ideaTopic.trim().slice(0, 26)} #${idx + 1}`
              : cand.title,
            hookLine:
              injectedHookText?.trim() ||
              (ideaTopic.trim()
                ? `${activeHookMeta.opener} (${ideaTopic.trim().slice(0, 28)})`
                : activeHookMeta.opener),
          })
        );
        onCandidatesChange(offlineList);
        setSummary(
          `${offlineList.length} ایده شورت با قلاب «${activeHookMeta.label}» برای ${activePlatformMeta.label} آماده شد.`
        );
        setExpandedId(offlineList[0]?.id ?? null);
        setError(null);
      } else {
        setError(
          err instanceof Error && err.message
            ? err.message
            : "خطا در ارتباط با سرور هوش مصنوعی."
        );
      }
    } finally {
      setLoading(false);
      abortRef.current = null;
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleCopyShortPack = (item: ShortsCandidate) => {
    const text = [
      `عنوان: ${item.title}`,
      `قلاب شروع: ${item.hookLine}`,
      `بازه: ${formatTime(item.start)} تا ${formatTime(item.end)}`,
      item.captions.length
        ? `کپشن‌ها:\n${item.captions.map((c) => `- ${c.text}`).join("\n")}`
        : "",
    ]
      .filter(Boolean)
      .join("\n");
    try {
      void navigator.clipboard?.writeText(text);
    } catch {
      // ignore clipboard errors
    }
    setCopiedId(item.id);
    window.setTimeout(() => setCopiedId((prev) => (prev === item.id ? null : prev)), 1800);
  };

  const handleApproveAll = () => {
    onCandidatesChange(candidates.map((c) => ({ ...c, status: "approved" })));
  };

  const updateOne = (id: string, patch: (c: ShortsCandidate) => ShortsCandidate) => {
    onCandidatesChange(candidates.map((c) => (c.id === id ? patch(c) : c)));
  };

  return (
    <div className="space-y-4 pb-6">
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <Scissors className="w-4 h-4 text-sky-400" />
          <h2 className="text-[13px] font-bold text-slate-100">
            AI Shorts Maker | سازنده هوشمند شورتز
          </h2>
        </div>
        <p className="text-[11px] leading-5 text-slate-400">
          ویدیو را تحلیل کن و بهترین لحظات را به شورتزهای عمودی ۹:۱۶ قابل پیش‌نمایش، ویرایش، انتقال به تایم‌لاین و خروجی جداگانه MP4 تبدیل کن.
        </p>
      </div>

      {injectedHookText && (
        <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="text-[10px] font-semibold text-rose-300 flex items-center gap-1">
              <Flame className="w-3 h-3" />
              قلاب متصل از Hook &amp; Retention Studio:
            </p>
            <p className="text-xs text-slate-100 mt-0.5 leading-5">{injectedHookText}</p>
          </div>
          <button
            type="button"
            onClick={onClearInjectedHook}
            className="p-1 text-slate-400 hover:text-white cursor-pointer shrink-0"
            aria-label="حذف قلاب متصل"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Generator Settings */}
      <div className="p-3 rounded-xl bg-[#141822] border border-white/[0.07] space-y-3">
        {/* Direct Video Upload + Idea + Viral Hook Formula */}
        <div className="space-y-2 pb-2.5 border-b border-white/[0.07]">
          {onUploadVideoFile && (
            <button
              type="button"
              data-testid="shorts-upload-video-btn"
              onClick={onUploadVideoFile}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-[11px] font-bold text-amber-200 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>آپلود مستقیم فایل ویدیو برای ساخت شورتز</span>
            </button>
          )}
          <label className="block space-y-1">
            <span className="block text-[10px] font-semibold text-amber-200/85">
              ایده یا موضوع شورت (اختیاری)
            </span>
            <input
              type="text"
              data-testid="shorts-idea-input"
              value={ideaTopic}
              onChange={(e) => setIdeaTopic(e.target.value)}
              placeholder="مثلاً: ۳ ترفند ادیت موبایل، واکنش شوک به گل دقیقه ۹۰..."
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#0F1219] border border-white/[0.1] text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-400/60"
            />
          </label>
          <div className="space-y-1">
            <span className="block text-[10px] font-semibold text-rose-200/85">
              فرمول قلاب جذب مخاطب (۳ ثانیه اول)
            </span>
            <select
              data-testid="shorts-hook-strategy"
              value={hookStrategy}
              onChange={(e) => setHookStrategy(e.target.value as HookStrategyId)}
              className="w-full px-2 py-1.5 rounded-lg bg-[#0F1219] border border-rose-400/30 text-[11px] text-slate-100"
            >
              {HOOK_STRATEGIES.map((hs) => (
                <option key={hs.id} value={hs.id}>
                  {hs.label} — {hs.hint}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Platform Selector */}
        <div className="space-y-1">
          <span className="block text-[10px] font-semibold text-amber-200/80">پلتفرم مقصد</span>
          <div className="grid grid-cols-2 gap-1.5">
            {SHORTS_PLATFORMS.map((pl) => (
              <button
                key={pl.id}
                type="button"
                data-testid={`shorts-platform-${pl.id}`}
                onClick={() => {
                  setPlatform(pl.id);
                  setMinDur(pl.min);
                  setMaxDur(pl.max);
                }}
                className={`py-1.5 px-2 rounded-lg text-[10.5px] font-bold border cursor-pointer transition-colors ${
                  platform === pl.id
                    ? "bg-sky-500/20 border-sky-400 text-sky-100"
                    : "bg-[#0F1219] border-white/[0.08] text-slate-400 hover:text-white"
                }`}
              >
                {pl.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          <label className="space-y-1">
            <span className="block text-[10px] text-slate-400">تعداد شورت</span>
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full px-2 py-1.5 rounded-lg bg-[#0F1219] border border-white/[0.08] text-xs text-slate-100 font-mono-num"
            >
              {[2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="block text-[10px] text-slate-400">حداقل (ثانیه)</span>
            <input
              type="number"
              min={8}
              max={45}
              value={minDur}
              onChange={(e) => setMinDur(Number(e.target.value))}
              className="w-full px-2 py-1.5 rounded-lg bg-[#0F1219] border border-white/[0.08] text-xs text-slate-100 font-mono-num"
            />
          </label>
          <label className="space-y-1">
            <span className="block text-[10px] text-slate-400">حداکثر (ثانیه)</span>
            <input
              type="number"
              min={15}
              max={90}
              value={maxDur}
              onChange={(e) => setMaxDur(Number(e.target.value))}
              className="w-full px-2 py-1.5 rounded-lg bg-[#0F1219] border border-white/[0.08] text-xs text-slate-100 font-mono-num"
            />
          </label>
        </div>

        {/* Caption style & 9:16 crop preset */}
        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="block text-[10px] text-slate-400">سبک کپشن شورت</span>
            <select
              value={captionStyle}
              onChange={(e) => setCaptionStyle(e.target.value as TextStyleId)}
              className="w-full px-2 py-1.5 rounded-lg bg-[#0F1219] border border-white/[0.08] text-[11px] text-slate-100"
            >
              {CAPTION_STYLES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="block text-[10px] text-slate-400">کادربندی ۹:۱۶</span>
            <select
              value={cropFocusPreset}
              onChange={(e) => setCropFocusPreset(e.target.value as CropFocusPreset)}
              className="w-full px-2 py-1.5 rounded-lg bg-[#0F1219] border border-white/[0.08] text-[11px] text-slate-100"
            >
              {CROP_PRESETS.map((cp) => (
                <option key={cp.id} value={cp.id}>
                  {cp.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Smart Shorts Enhancements */}
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => setAutoLoop((v) => !v)}
            className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[10.5px] font-semibold border cursor-pointer ${
              autoLoop
                ? "bg-emerald-500/18 border-emerald-400/45 text-emerald-200"
                : "bg-[#0F1219] border-white/[0.08] text-slate-400"
            }`}
          >
            <Repeat2 className="w-3 h-3" />
            لوپ جذاب پایان {autoLoop ? "✓" : ""}
          </button>
          <button
            type="button"
            onClick={() => setIncludeCta((v) => !v)}
            className={`inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[10.5px] font-semibold border cursor-pointer ${
              includeCta
                ? "bg-amber-500/18 border-amber-400/45 text-amber-200"
                : "bg-[#0F1219] border-white/[0.08] text-slate-400"
            }`}
          >
            <Flame className="w-3 h-3" />
            دعوت به اقدام (CTA) {includeCta ? "✓" : ""}
          </button>
        </div>

        <textarea
          rows={2}
          value={customPrompt}
          onChange={(e) => setCustomPrompt(e.target.value)}
          placeholder="تمرکز دلخواه (مثلاً: لحظات خنده‌دار دونفره، گل‌های آخر یا واکنش‌های شوک)..."
          className="w-full px-3 py-2 rounded-lg bg-[#0F1219] border border-white/[0.08] text-xs text-slate-100 placeholder:text-slate-500 resize-none focus:outline-none focus:border-sky-400/60"
        />

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void handleGenerate()}
            disabled={loading}
            className="flex-1 inline-flex items-center justify-center gap-2 py-2.5 px-3 text-xs font-bold bg-sky-500 hover:bg-sky-400 text-[#0B0D11] rounded-lg transition-colors cursor-pointer disabled:opacity-60 min-h-[40px]"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                در حال کشف بهترین شورتز...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                تحلیل و ساخت پیشنهاد شورتز
              </>
            )}
          </button>
          {loading && (
            <button
              type="button"
              onClick={handleStop}
              className="inline-flex items-center gap-1 px-3 py-2.5 text-xs font-semibold text-red-200 bg-red-500/20 hover:bg-red-500/30 border border-red-500/40 rounded-lg cursor-pointer min-h-[40px]"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              توقف
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/30 text-xs text-red-300 leading-6">
          {error}
        </div>
      )}

      {summary && (
        <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-[11px] text-emerald-200 leading-5">
          {summary}
        </div>
      )}

      {/* Candidates list */}
      {candidates.length === 0 ? (
        <div className="p-5 rounded-xl bg-[#141822]/60 border border-dashed border-white/[0.1] text-center space-y-1.5">
          <p className="text-xs font-medium text-slate-300">هنوز شورت پیشنهادی ساخته نشده</p>
          <p className="text-[11px] text-slate-500 leading-5">
            روی دکمه تحلیل کلیک کن تا هوش مصنوعی بر اساس پلان‌ها، زیرنویس‌ها و فریم‌های ویدیو چند ایده متنوع بسازد.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2 text-[11px]">
            <span className="font-bold text-slate-300">
              پیشنهادها ({candidates.length})
            </span>
            <button
              type="button"
              onClick={handleApproveAll}
              className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-semibold cursor-pointer"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              تأیید همه
            </button>
          </div>
          {candidates.map((item) => {
            const expanded = expandedId === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-xl border transition-colors ${
                  item.status === "approved"
                    ? "bg-emerald-500/[0.06] border-emerald-500/40"
                    : item.status === "rejected"
                    ? "bg-[#11141B] border-white/[0.05] opacity-60"
                    : "bg-[#141822] border-white/[0.08]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : item.id)}
                  className="w-full p-3 text-right cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-xs font-bold text-slate-100 truncate">{item.title}</p>
                      <p className="text-[11px] text-slate-400">
                        {getShortsStyleLabel(item.style)} ·{" "}
                        <span className="font-mono-num text-amber-300">
                          {formatTime(item.start)}–{formatTime(item.end)}
                        </span>{" "}
                        (<span className="font-mono-num">{Math.round(item.targetDuration)}s</span>)
                      </p>
                    </div>
                    <span className="text-[11px] font-mono-num font-bold text-sky-300 shrink-0">
                      تخمین {item.estimatedScore}
                    </span>
                  </div>
                </button>

                {expanded && (
                  <div className="px-3 pb-3 pt-2 border-t border-white/[0.06] space-y-3">
                    <p className="text-[11px] text-slate-300 leading-5">{item.reason}</p>

                    <label className="block space-y-1">
                      <span className="text-[10px] text-slate-400">عنوان شورت</span>
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) =>
                          updateOne(item.id, (c) => ({ ...c, title: e.target.value }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#0F1219] border border-white/[0.08] text-xs text-slate-100"
                      />
                    </label>

                    <label className="block space-y-1">
                      <span className="text-[10px] text-slate-400">متن قلاب شروع شورت</span>
                      <input
                        type="text"
                        value={item.hookLine}
                        onChange={(e) =>
                          updateOne(item.id, (c) => ({ ...c, hookLine: e.target.value }))
                        }
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#0F1219] border border-white/[0.08] text-xs text-slate-100"
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() => handleCopyShortPack(item)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/[0.06] hover:bg-white/[0.12] text-[10.5px] font-semibold text-amber-200 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      {copiedId === item.id ? "کپی شد ✓" : "کپی عنوان، قلاب و کپشن‌ها"}
                    </button>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px]">
                          <span className="text-slate-400">شروع</span>
                          <span className="font-mono-num text-amber-300">{formatTime(item.start)}</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={Math.max(0, safeDur - 3)}
                          step={0.5}
                          value={item.start}
                          onChange={(e) =>
                            updateOne(item.id, (c) =>
                              trimShortsCandidate(c, Number(e.target.value), c.end, safeDur)
                            )
                          }
                          className="w-full studio-slider"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-[10px]">
                          <span className="text-slate-400">پایان</span>
                          <span className="font-mono-num text-amber-300">{formatTime(item.end)}</span>
                        </div>
                        <input
                          type="range"
                          min={Math.min(safeDur, item.start + 3)}
                          max={safeDur}
                          step={0.5}
                          value={item.end}
                          onChange={(e) =>
                            updateOne(item.id, (c) =>
                              trimShortsCandidate(c, c.start, Number(e.target.value), safeDur)
                            )
                          }
                          className="w-full studio-slider"
                        />
                      </div>
                    </div>

                    <p className="text-[10px] text-slate-400">
                      موزیک پیشنهادی: <span className="text-slate-200">{item.musicMood}</span> ·{" "}
                      کپشن: <span className="font-mono-num">{item.captions.length}</span> · میم:{" "}
                      <span className="font-mono-num">{item.memes.length}</span> · SFX:{" "}
                      <span className="font-mono-num">{item.sfx.length}</span>
                    </p>

                    <div className="grid grid-cols-3 gap-1.5">
                      <button
                        type="button"
                        onClick={() => onPreviewRange(item.start, item.end)}
                        className="inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium bg-white/[0.06] hover:bg-white/[0.12] text-slate-100 rounded-lg cursor-pointer"
                      >
                        <Play className="w-3 h-3" />
                        پیش‌نمایش
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateOne(item.id, (c) => ({ ...c, status: "approved" }))
                        }
                        className="inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 rounded-lg cursor-pointer"
                      >
                        <Check className="w-3 h-3" />
                        تأیید
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateOne(item.id, (c) => ({ ...c, status: "rejected" }))
                        }
                        className="inline-flex items-center justify-center gap-1 py-1.5 text-[11px] font-medium bg-red-500/10 hover:bg-red-500/20 text-red-300 rounded-lg cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                        رد
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() => onTransferShortToTimeline(item)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-2 text-[11px] font-bold bg-amber-500 hover:bg-amber-400 text-[#0B0D11] rounded-lg cursor-pointer"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        انتقال به تایم‌لاین ۹:۱۶
                      </button>
                      <button
                        type="button"
                        onClick={() => onExportShort(item)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-2 text-[11px] font-bold bg-sky-500/20 hover:bg-sky-500/30 text-sky-200 border border-sky-500/40 rounded-lg cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        خروجی MP4 شورت
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
