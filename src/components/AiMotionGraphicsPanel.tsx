import { useEffect, useState } from "react";
import {
  Clapperboard,
  Copy,
  Film,
  Loader2,
  Layers,
  Plus,
  Replace,
  Sparkles,
  Trash2,
  Type,
  Volume2,
  Wand2,
} from "lucide-react";
import type { ChannelModeId, VideoSegment } from "../types/editor";
import { postAiJson } from "../utils/aiClient";
import { buildOfflineMotionGraphicsPlan, isOfflineOrQuotaError } from "../utils/offlineAiEngine";
import { loadWorkspaceDraft, patchWorkspaceDraft } from "../utils/workspaceAutosave";
import {
  MOTION_GRAPHICS_STYLES,
  type MotionGraphicsPlan,
  type MotionGraphicsStyleId,
} from "../utils/motionGraphicsPlanner";

interface AiMotionGraphicsPanelProps {
  duration: number;
  channelMode: ChannelModeId;
  segments: VideoSegment[];
  onApplyPlan: (plan: MotionGraphicsPlan, mode: "append" | "replace") => void;
  captureKeyframes?: () => Promise<Array<{ time: number; dataUrl: string }>>;
}

const QUICK_IDEAS = [
  "ورودی وایرال با تیتر درشت، زوم ضربه‌ای و ووش",
  "حال‌وهوای شورتز سریع با کینتیک فارسی و نئون",
  "موشن‌گرافیک سینمایی با نشت نور و فونت شیک",
  "کاغذ رنگی و فشفشه روی لحظات اوج + افکت جشن",
];

export function AiMotionGraphicsPanel({
  duration,
  channelMode,
  segments,
  onApplyPlan,
  captureKeyframes,
}: AiMotionGraphicsPanelProps) {
  const savedMotion = loadWorkspaceDraft().motion;
  const [styleId, setStyleId] = useState<MotionGraphicsStyleId>(() => {
    const s = savedMotion?.styleId as MotionGraphicsStyleId | undefined;
    return s && MOTION_GRAPHICS_STYLES.some((x) => x.id === s) ? s : "random_auto";
  });
  const [prompt, setPrompt] = useState(() => savedMotion?.prompt || "");
  const [headline, setHeadline] = useState(() => savedMotion?.headline || "");
  const [density, setDensity] = useState<"minimal" | "balanced" | "packed">(() => {
    const d = savedMotion?.density;
    return d === "minimal" || d === "packed" ? d : "balanced";
  });
  const [targetScope, setTargetScope] = useState<"full" | "hook_only" | "highlights">(() => {
    const t = savedMotion?.targetScope;
    return t === "hook_only" || t === "highlights" ? t : "full";
  });
  const [intensity, setIntensity] = useState(() =>
    typeof savedMotion?.intensity === "number" ? savedMotion.intensity : 1
  );
  const [includeTransitions, setIncludeTransitions] = useState(
    () => savedMotion?.includeTransitions ?? true
  );
  const [includeAtmosphere, setIncludeAtmosphere] = useState(
    () => savedMotion?.includeAtmosphere ?? true
  );
  const [includeSfx, setIncludeSfx] = useState(() => savedMotion?.includeSfx ?? true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<MotionGraphicsPlan | null>(null);
  const [appliedBadge, setAppliedBadge] = useState<string | null>(null);
  const [copiedPlan, setCopiedPlan] = useState(false);

  useEffect(() => {
    patchWorkspaceDraft({
      motion: {
        prompt,
        styleId,
        intensity,
        density,
        targetScope,
        headline,
        includeTransitions,
        includeAtmosphere,
        includeSfx,
      },
    });
  }, [prompt, styleId, intensity, density, targetScope, headline, includeTransitions, includeAtmosphere, includeSfx]);

  const selectedStyle =
    MOTION_GRAPHICS_STYLES.find((s) => s.id === styleId) || MOTION_GRAPHICS_STYLES[0];

  const handleGenerate = async (customPrompt?: string) => {
    if (loading) return;
    setLoading(true);
    setError(null);
    setAppliedBadge(null);

    const effectiveIntensity =
      density === "minimal"
        ? Math.max(0.45, intensity * 0.72)
        : density === "packed"
        ? Math.min(1.4, intensity * 1.2)
        : intensity;

    const scopeNote =
      targetScope === "hook_only"
        ? "تمرکز فقط روی ۵ ثانیه اول (قلاب شروع پرقدرت)."
        : targetScope === "highlights"
        ? "تمرکز فقط روی لحظات اوج و برش‌های مهم."
        : "پوشش کامل و متوازن از ابتدا تا انتهای ویدیو.";

    const combinedPrompt = [
      (customPrompt ?? prompt).trim() || selectedStyle.defaultPrompt,
      scopeNote,
      headline.trim() ? `تیتر اصلی شروع حتما این متن باشد: «${headline.trim()}».` : "",
      density === "minimal"
        ? "تراکم کم و شیک."
        : density === "packed"
        ? "تراکم بالا، پویا و سرشار از کینتیک تایپوگرافی."
        : "",
    ]
      .filter(Boolean)
      .join(" ");

    const decoratePlan = (rawPlan: MotionGraphicsPlan): MotionGraphicsPlan => {
      let nextTexts = rawPlan.textOverlays;
      if (headline.trim()) {
        if (nextTexts.length > 0) {
          nextTexts = nextTexts.map((t, idx) =>
            idx === 0 ? { ...t, text: headline.trim(), start: 0 } : t
          );
        } else {
          nextTexts = [
            {
              id: `mg_headline_${Date.now()}`,
              start: 0,
              end: Math.min(Math.max(2, duration), 3.2),
              text: headline.trim(),
              style: "bold_pop",
              x: 0.5,
              y: 0.2,
              scale: 1.15,
              animIn: "elastic_pop",
              animOut: "fade",
            },
          ];
        }
      }
      if (targetScope === "hook_only") {
        const cap = Math.min(Math.max(3, duration), 6);
        return {
          ...rawPlan,
          textOverlays: nextTexts.filter((t) => t.start < cap).map((t) => ({ ...t, end: Math.min(t.end, cap) })),
          fxClips: rawPlan.fxClips.filter((f) => f.start < cap),
          transitionClips: rawPlan.transitionClips.filter((tr) => tr.start < cap),
          animatedOverlays: rawPlan.animatedOverlays.filter((ov) => ov.start < cap),
          sfxEvents: rawPlan.sfxEvents.filter((s) => s.time < cap),
        };
      }
      return { ...rawPlan, textOverlays: nextTexts };
    };

    try {
      const keyframes = captureKeyframes ? await captureKeyframes() : [];
      const data = await postAiJson<MotionGraphicsPlan>(
        "/api/ai-motion-graphics",
        {
          prompt: combinedPrompt,
          styleId,
          channelMode,
          duration: Math.max(2, duration),
          intensity: effectiveIntensity,
          includeTransitions,
          includeAtmosphere,
          includeSfx,
          segments: segments.map((s) => ({
            start: s.start,
            end: s.end,
            label: s.label,
            category: s.category,
            keep: s.keep,
          })),
          keyframes,
        },
        { timeoutMs: 75_000, contextLabel: "استودیوی موشن‌گرافیک" }
      );
      setPlan(decoratePlan(data));
    } catch (err: unknown) {
      if (isOfflineOrQuotaError(err)) {
        const offlinePlan = buildOfflineMotionGraphicsPlan({
          duration: Math.max(2, duration),
          styleId,
          intensity: effectiveIntensity,
          includeAtmosphere,
          includeTransitions,
          includeSfx,
          segments,
        });
        setPlan(decoratePlan(offlinePlan));
        setError(null);
      } else {
        setError(
          err instanceof Error ? err.message : "خطا در طراحی موشن‌گرافیک هوشمند."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const applyWithMode = (mode: "append" | "replace") => {
    if (!plan) return;
    onApplyPlan(plan, mode);
    setAppliedBadge(
      mode === "append"
        ? "به لایه‌های تایم‌لاین اضافه شد!"
        : "روی لایه‌های موشن جایگزین شد!"
    );
  };

  const handleCopyPlan = () => {
    if (!plan) return;
    const text = [
      plan.summary,
      ...plan.textOverlays.map((t) => `[${t.start.toFixed(1)}s-${t.end.toFixed(1)}s] ${t.text}`),
    ].join("\n");
    try {
      void navigator.clipboard?.writeText(text);
    } catch {
      // ignore
    }
    setCopiedPlan(true);
    window.setTimeout(() => setCopiedPlan(false), 1800);
  };

  return (
    <div className="p-3 space-y-3 text-amber-50/90" data-testid="ai-motion-graphics-panel">
      <div className="rounded-xl p-3 bg-gradient-to-br from-[#2A1D16] to-[#1A120E] border border-amber-400/25 space-y-1.5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-500/20 border border-amber-400/40 flex items-center justify-center">
            <Clapperboard className="w-4 h-4 text-amber-300" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-extrabold text-[#FBF4ED]">
              استودیوی موشن‌گرافیک هوشمند
            </h3>
            <p className="text-[10px] text-amber-100/65 leading-4">
              با یک دستور کوتاه، تیتر کینتیک فارسی، زوم ضربه‌ای، ترنزیشن و افکت صوتی شبیه شورتز می‌سازد.
            </p>
          </div>
        </div>
      </div>

      {/* Style Presets */}
      <div className="space-y-1.5">
        <div className="text-[11px] font-bold text-amber-100/80">سبک موشن‌گرافیک</div>
        <div className="grid grid-cols-2 gap-1.5">
          {MOTION_GRAPHICS_STYLES.map((st) => {
            const active = styleId === st.id;
            return (
              <button
                key={st.id}
                type="button"
                data-testid={`mg-style-${st.id}`}
                onClick={() => setStyleId(st.id)}
                className={`text-right p-2 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? "bg-amber-500/20 border-amber-400 text-[#FBF4ED]"
                    : "bg-[#211813] border-white/[0.08] text-amber-100/70 hover:border-amber-200/30"
                }`}
              >
                <div className="flex items-center gap-1.5">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: st.accentHex }}
                  />
                  <span className="text-[11px] font-bold truncate">{st.label}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Minimal Prompt Input */}
      <div className="space-y-1.5">
        <label htmlFor="mg-prompt-input" className="block text-[11px] font-bold text-amber-100/80">
          توضیح کوتاه (اختیاری)
        </label>
        <textarea
          id="mg-prompt-input"
          data-testid="mg-prompt-input"
          rows={3}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={selectedStyle.defaultPrompt}
          className="w-full px-2.5 py-2 text-xs leading-5 rounded-lg bg-[#140F0D] border border-amber-200/15 text-[#FBF4ED] placeholder:text-amber-100/35 focus:outline-none focus:border-amber-400/60 resize-none"
        />
        <div className="flex flex-wrap gap-1">
          {QUICK_IDEAS.map((idea) => (
            <button
              key={idea}
              type="button"
              onClick={() => setPrompt(idea)}
              className="px-2 py-1 rounded-md bg-white/[0.05] hover:bg-amber-500/15 border border-white/[0.07] text-[10px] text-amber-100/75 cursor-pointer"
            >
              {idea}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Hook Headline & Placement Options */}
      <div className="space-y-1.5">
        <label htmlFor="mg-headline-input" className="block text-[11px] font-bold text-amber-100/80">
          تیتر اصلی شروع (اختیاری)
        </label>
        <input
          id="mg-headline-input"
          data-testid="mg-headline-input"
          type="text"
          value={headline}
          onChange={(e) => setHeadline(e.target.value)}
          placeholder="مثال: این اشتباه ویدیوت رو می‌کشه!"
          className="w-full px-2.5 py-2 text-xs rounded-lg bg-[#140F0D] border border-amber-200/15 text-[#FBF4ED] placeholder:text-amber-100/35 focus:outline-none focus:border-amber-400/60"
        />
      </div>

      {/* Density & Target Scope */}
      <div className="grid grid-cols-2 gap-2">
        <div className="space-y-1">
          <span className="block text-[10px] font-semibold text-amber-100/75">تراکم موشن</span>
          <select
            value={density}
            onChange={(e) => setDensity(e.target.value as "minimal" | "balanced" | "packed")}
            className="w-full px-2 py-1.5 text-[11px] rounded-lg bg-[#140F0D] border border-amber-200/15 text-[#FBF4ED]"
          >
            <option value="minimal">کم و شیک</option>
            <option value="balanced">متعادل</option>
            <option value="packed">پرانرژی و زیاد</option>
          </select>
        </div>
        <div className="space-y-1">
          <span className="block text-[10px] font-semibold text-amber-100/75">محدوده اعمال</span>
          <select
            value={targetScope}
            onChange={(e) => setTargetScope(e.target.value as "full" | "hook_only" | "highlights")}
            className="w-full px-2 py-1.5 text-[11px] rounded-lg bg-[#140F0D] border border-amber-200/15 text-[#FBF4ED]"
          >
            <option value="full">کل ویدیو</option>
            <option value="hook_only">فقط قلاب شروع</option>
            <option value="highlights">فقط لحظات اوج</option>
          </select>
        </div>
      </div>

      {/* Intensity + Layer Toggles */}
      <div className="rounded-lg p-2.5 bg-[#1C1410] border border-amber-200/10 space-y-2">
        <div className="flex items-center justify-between text-[11px]">
          <span className="text-amber-100/75">شدت و انرژی موشن</span>
          <span className="font-mono-num font-bold text-amber-300">
            {Math.round(intensity * 100)}%
          </span>
        </div>
        <input
          type="range"
          min={0.4}
          max={1.4}
          step={0.05}
          value={intensity}
          onChange={(e) => setIntensity(Number(e.target.value))}
          aria-label="شدت موشن‌گرافیک"
          className="w-full studio-slider"
        />
        <div className="grid grid-cols-3 gap-1 pt-1">
          <button
            type="button"
            onClick={() => setIncludeTransitions((v) => !v)}
            className={`py-1.5 rounded-md text-[10px] font-semibold border cursor-pointer ${
              includeTransitions
                ? "bg-amber-500/20 border-amber-400/50 text-amber-100"
                : "bg-[#140F0D] border-white/10 text-amber-100/45"
            }`}
          >
            ترنزیشن {includeTransitions ? "✓" : ""}
          </button>
          <button
            type="button"
            onClick={() => setIncludeAtmosphere((v) => !v)}
            className={`py-1.5 rounded-md text-[10px] font-semibold border cursor-pointer ${
              includeAtmosphere
                ? "bg-amber-500/20 border-amber-400/50 text-amber-100"
                : "bg-[#140F0D] border-white/10 text-amber-100/45"
            }`}
          >
            ذرات/جو {includeAtmosphere ? "✓" : ""}
          </button>
          <button
            type="button"
            onClick={() => setIncludeSfx((v) => !v)}
            className={`py-1.5 rounded-md text-[10px] font-semibold border cursor-pointer ${
              includeSfx
                ? "bg-amber-500/20 border-amber-400/50 text-amber-100"
                : "bg-[#140F0D] border-white/10 text-amber-100/45"
            }`}
          >
            صداگذاری {includeSfx ? "✓" : ""}
          </button>
        </div>
      </div>

      <button
        type="button"
        data-testid="mg-generate-btn"
        disabled={loading}
        onClick={() => void handleGenerate()}
        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#120C08] text-xs font-extrabold cursor-pointer transition-colors min-h-[42px]"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            در حال طراحی موشن‌گرافیک...
          </>
        ) : (
          <>
            <Wand2 className="w-4 h-4" />
            ساخت موشن‌گرافیک خودکار
          </>
        )}
      </button>

      {error && (
        <div className="p-2.5 rounded-lg bg-red-500/15 border border-red-400/35 text-[11px] text-red-100 leading-5">
          {error}
        </div>
      )}

      {plan && (
        <div
          data-testid="mg-plan-result"
          className="rounded-xl p-3 bg-[#1E1510] border border-amber-400/30 space-y-2.5"
        >
          <div className="flex items-start gap-2">
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            <p className="text-[11px] leading-5 text-amber-50">{plan.summary}</p>
          </div>

          <div className="grid grid-cols-2 gap-1.5 text-[10px]">
            <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-white/[0.04]">
              <Type className="w-3.5 h-3.5 text-amber-300" />
              <span>{plan.textOverlays.length} تیتر کینتیک</span>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-white/[0.04]">
              <Film className="w-3.5 h-3.5 text-orange-300" />
              <span>{plan.fxClips.length} افکت/زوم</span>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-white/[0.04]">
              <Layers className="w-3.5 h-3.5 text-emerald-300" />
              <span>
                {plan.transitionClips.length} ترنزیشن · {plan.animatedOverlays.length} پوشش
              </span>
            </div>
            <div className="flex items-center gap-1.5 px-2 py-1.5 rounded-md bg-white/[0.04]">
              <Volume2 className="w-3.5 h-3.5 text-sky-300" />
              <span>{plan.sfxEvents.length} افکت صوتی</span>
            </div>
          </div>

          {plan.textOverlays.length > 0 && (
            <div className="space-y-1.5 max-h-40 overflow-y-auto timeline-scroll">
              <div className="flex items-center justify-between text-[10px] text-amber-200/70">
                <span>ویرایش متن تیترها قبل از اعمال:</span>
                <button
                  type="button"
                  onClick={handleCopyPlan}
                  className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-100 cursor-pointer"
                >
                  <Copy className="w-3 h-3" />
                  {copiedPlan ? "کپی شد ✓" : "کپی لیست"}
                </button>
              </div>
              {plan.textOverlays.slice(0, 8).map((t) => (
                <div
                  key={t.id}
                  className="flex items-center gap-1.5 px-1.5 py-1 rounded bg-[#140F0D] text-[10px]"
                >
                  <input
                    type="text"
                    value={t.text}
                    onChange={(e) =>
                      setPlan((prev) =>
                        prev
                          ? {
                              ...prev,
                              textOverlays: prev.textOverlays.map((item) =>
                                item.id === t.id ? { ...item, text: e.target.value } : item
                              ),
                            }
                          : prev
                      )
                    }
                    className="flex-1 min-w-0 px-1.5 py-0.5 rounded bg-[#1F1713] border border-amber-200/10 text-amber-50 font-semibold focus:outline-none focus:border-amber-400/60"
                  />
                  <span className="font-mono-num text-amber-200/60 shrink-0">
                    {t.start.toFixed(1)}s
                  </span>
                  <button
                    type="button"
                    aria-label="حذف این تیتر"
                    onClick={() =>
                      setPlan((prev) =>
                        prev
                          ? {
                              ...prev,
                              textOverlays: prev.textOverlays.filter((item) => item.id !== t.id),
                            }
                          : prev
                      )
                    }
                    className="p-0.5 text-amber-100/40 hover:text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              data-testid="mg-apply-append"
              onClick={() => applyWithMode("append")}
              className="inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#120C08] text-[11px] font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              افزودن به تایم‌لاین
            </button>
            <button
              type="button"
              data-testid="mg-apply-replace"
              onClick={() => applyWithMode("replace")}
              className="inline-flex items-center justify-center gap-1 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] border border-white/15 text-amber-100 text-[11px] font-semibold cursor-pointer"
            >
              <Replace className="w-3.5 h-3.5" />
              جایگزینی لایه‌ها
            </button>
          </div>

          {appliedBadge && (
            <div className="text-center text-[11px] font-bold text-emerald-300">
              ✓ {appliedBadge}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
