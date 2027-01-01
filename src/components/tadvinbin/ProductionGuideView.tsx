import {
  AlertCircle,
  AlertTriangle,
  BookmarkCheck,
  BookOpenCheck,
  Camera,
  CheckCircle2,
  Clapperboard,
  Copy,
  Cpu,
  ExternalLink,
  Film,
  Flame,
  Hash,
  Lightbulb,
  Link2,
  Loader2,
  MessageSquare,
  Plus,
  Scissors,
  Send,
  Sparkles,
  Trash2,
  TrendingUp,
  Users,
  Wand2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { loadWorkspaceDraft, patchWorkspaceDraft } from "../../utils/workspaceAutosave";
import { postAiJson } from "../../utils/aiClient";
import {
  PLATFORM_META,
  SCENE_SECTION_META,
  bridgeFromBlueprint,
  detectReferencePlatform,
  inferSceneSectionType,
  normalizeReferenceUrl,
  type ActiveStyleBridge,
  type BlueprintFormatCategory,
  type BlueprintPlannerMode,
  type ProductionBlueprint,
} from "../../utils/referenceLinks";

const STORAGE_KEY = "tadvinbin_production_blueprints_v1";
const EQUIPMENT_STORAGE_KEY = "tadvinbin_equipment_items_v1";

function loadBlueprints(): ProductionBlueprint[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveBlueprints(items: ProductionBlueprint[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.slice(0, 30)));
  } catch {
    // ignore quota error
  }
}

export interface GuideSourceContext {
  sourceTitle: string;
  sourceUrl?: string;
  styleContext: string;
}

interface ProductionGuideViewProps {
  initialContext?: GuideSourceContext | null;
  onClearInitialContext?: () => void;
  activeStyleBridge?: ActiveStyleBridge | null;
  castContext?: string;
  onSetActiveStyleBridge: (bridge: ActiveStyleBridge) => void;
  onSendPromptToEditor: (prompt: string, bridge?: ActiveStyleBridge) => void;
  onNotify: (msg: string) => void;
}

const SHORT_DURATION_SEGMENTS = [
  { id: "15-30s", label: "۱۵ تا ۳۰ ثانیه", minutes: 0.5 },
  { id: "30-60s", label: "۳۰ تا ۶۰ ثانیه", minutes: 1 },
  { id: "1-2m", label: "۱ تا ۲ دقیقه", minutes: 1.5 },
  { id: "2-3m", label: "۲ تا ۳ دقیقه", minutes: 2.5 },
  { id: "3-5m", label: "۳ تا ۵ دقیقه", minutes: 4 },
];

const SHORT_STYLE_TAGS = ["شورتز", "ریلز اینستاگرام", "موشن‌گرافی", "تیک‌تاک"];

const LONG_DURATION_MARKERS = [5, 10, 15, 20, 30, 40];

const PLATFORM_OPTIONS = [
  "اینستاگرام ریلز",
  "یوتیوب",
  "یوتیوب شورتز",
  "آپارات",
  "تیک‌تاک",
  "چندپلتفرمه (همه)",
];

const EQUIPMENT_PRESETS = [
  "گوشی هوشمند",
  "سامسونگ S24 Ultra (8K / پروکسی)",
  "سه‌پایه یا گیمبال",
  "میکروفون یقه‌ای بی‌سیم",
  "میکروفون رومیزی / پادکست",
  "رینگ‌لایت یا سافت‌باکس",
  "نور طبیعی پنجره / فضای باز",
  "ضبط صفحه‌نمایش و گیم (کامپیوتر)",
  "پرده سبز",
  "دوربین دوم برای زاویه اضافه",
  "همراه / دوست برای فیس‌کم دونفره",
  "نور معمولی اتاق",
];

function loadEquipmentItems(): string[] {
  try {
    const raw = localStorage.getItem(EQUIPMENT_STORAGE_KEY);
    if (!raw) return ["گوشی هوشمند", "نور معمولی اتاق"];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const clean = parsed.map((x) => String(x || "").trim()).filter(Boolean);
      return clean.length > 0 ? clean : ["گوشی هوشمند", "نور معمولی اتاق"];
    }
    return ["گوشی هوشمند", "نور معمولی اتاق"];
  } catch {
    return ["گوشی هوشمند", "نور معمولی اتاق"];
  }
}

function saveEquipmentItems(items: string[]): void {
  try {
    localStorage.setItem(EQUIPMENT_STORAGE_KEY, JSON.stringify(items.slice(0, 24)));
  } catch {
    // ignore storage quota errors
  }
}

const QUICK_TOPIC_IDEAS = [
  "می‌خوام یک ویدیوی گیمینگ فوتبالی پرهیجان با فیس‌کم بگیرم",
  "می‌خوام یک ریلز آموزشی سریع ۶۰ ثانیه‌ای با قلاب قوی ضبط کنم",
  "می‌خوام یک ویدیوی آنباکس و بررسی محصول حرفه‌ای بسازم",
  "می‌خوام یک ولاگ کوتاه و جذاب از تجربه روزمره‌ام بگیرم",
  "می‌خوام یک چالش یا کمدی و میم با ریتم تند ضبط کنم",
];

function formatMinutesFa(minutes: number, formatCategory: BlueprintFormatCategory): string {
  if (formatCategory === "youtube_long") {
    return `${Math.round(minutes)} دقیقه (یوتیوب بلند)`;
  }
  if (minutes < 1) {
    return `${Math.round(minutes * 60)} ثانیه`;
  }
  const rounded = Math.round(minutes * 2) / 2;
  return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)} دقیقه`;
}

export function ProductionGuideView({
  initialContext,
  onClearInitialContext,
  activeStyleBridge,
  castContext = "",
  onSetActiveStyleBridge,
  onSendPromptToEditor,
  onNotify,
}: ProductionGuideViewProps) {
  const [blueprints, setBlueprints] = useState<ProductionBlueprint[]>(() => loadBlueprints());
  const [activeId, setActiveId] = useState<string | null>(() => loadBlueprints()[0]?.id ?? null);
  const [sourceCtx, setSourceCtx] = useState<GuideSourceContext | null>(initialContext ?? null);
  const savedGuideDraft = loadWorkspaceDraft().tadvinBin;
  const [plannerMode, setPlannerMode] = useState<BlueprintPlannerMode>(() => {
    if (initialContext?.sourceUrl) return "with_reference_link";
    const m = savedGuideDraft?.guidePlannerMode;
    if (m === "no_idea" || m === "topic_only" || m === "with_reference_link") return m;
    return "topic_only";
  });
  const [formatCategory, setFormatCategory] = useState<BlueprintFormatCategory>(() =>
    savedGuideDraft?.guideFormatCategory === "youtube_long" ? "youtube_long" : "short_video"
  );
  const [longMinutes, setLongMinutes] = useState<number>(() => {
    const d = savedGuideDraft?.guideDurationMinutes;
    return savedGuideDraft?.guideFormatCategory === "youtube_long" && typeof d === "number" && d >= 5 && d <= 40
      ? Math.round(d)
      : 12;
  });
  const [shortMinutes, setShortMinutes] = useState<number>(() => {
    const d = savedGuideDraft?.guideDurationMinutes;
    return savedGuideDraft?.guideFormatCategory !== "youtube_long" && typeof d === "number" && d >= 0.5 && d <= 5
      ? d
      : 1.5;
  });
  const [shortTag, setShortTag] = useState<string>("ریلز اینستاگرام");
  const [equipmentItems, setEquipmentItems] = useState<string[]>(() => loadEquipmentItems());
  const [customEquipInput, setCustomEquipInput] = useState("");
  const [referenceUrl, setReferenceUrl] = useState(
    () => initialContext?.sourceUrl || savedGuideDraft?.guideInspoLink || ""
  );
  const [goalTopic, setGoalTopic] = useState(() => savedGuideDraft?.guideGoalTopic || "");
  const [targetPlatform, setTargetPlatform] = useState(PLATFORM_OPTIONS[0]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    patchWorkspaceDraft({
      tadvinBin: {
        guideGoalTopic: goalTopic,
        guidePlannerMode: plannerMode,
        guideFormatCategory: formatCategory,
        guideDurationMinutes: formatCategory === "youtube_long" ? longMinutes : shortMinutes,
        guideInspoLink: referenceUrl,
      },
    });
  }, [goalTopic, plannerMode, formatCategory, longMinutes, shortMinutes, referenceUrl]);

  // Follow-up Q&A inside active blueprint
  const [qaInput, setQaInput] = useState("");
  const [qaLoading, setQaLoading] = useState(false);
  const [qaError, setQaError] = useState<string | null>(null);

  const detectedRefPlatform = useMemo(() => {
    const safe = normalizeReferenceUrl(referenceUrl);
    if (!safe) return null;
    return PLATFORM_META[detectReferencePlatform(safe)];
  }, [referenceUrl]);

  const effectiveMinutes = formatCategory === "youtube_long" ? longMinutes : shortMinutes;
  const effectiveDurationLabel =
    formatCategory === "youtube_long"
      ? `${longMinutes} دقیقه (یوتیوب بلند)`
      : `${formatMinutesFa(shortMinutes, "short_video")} (${shortTag})`;

  useEffect(() => {
    saveBlueprints(blueprints);
  }, [blueprints]);

  useEffect(() => {
    saveEquipmentItems(equipmentItems);
  }, [equipmentItems]);

  useEffect(() => {
    if (initialContext) {
      setSourceCtx(initialContext);
      if (initialContext.sourceUrl) {
        setReferenceUrl(initialContext.sourceUrl);
        setPlannerMode("with_reference_link");
      } else {
        setPlannerMode("with_reference_link");
      }
      if (!goalTopic.trim()) {
        setGoalTopic(`می‌خوام یک ویدیوی جدید شبیه «${initialContext.sourceTitle}» و با همین سبک بسازم`);
      }
      onClearInitialContext?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialContext]);

  const activeBp = blueprints.find((b) => b.id === activeId) ?? null;

  function togglePresetEquipment(item: string) {
    setEquipmentItems((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  }

  function addCustomEquipment() {
    const clean = customEquipInput.trim();
    if (!clean) return;
    setEquipmentItems((prev) => (prev.includes(clean) ? prev : [...prev, clean]));
    setCustomEquipInput("");
  }

  function removeEquipmentItem(item: string) {
    setEquipmentItems((prev) => prev.filter((x) => x !== item));
  }

  async function generateBlueprint(overrides?: {
    mode?: BlueprintPlannerMode;
    goalTopic?: string;
  }) {
    setError(null);

    const runMode = overrides?.mode ?? plannerMode;
    const runTopic = (overrides?.goalTopic ?? goalTopic).trim();
    const trimmedUrl = referenceUrl.trim();

    if (runMode === "with_reference_link" && !trimmedUrl && !sourceCtx) {
      setError(
        "لطفاً لینک یک ویدیوی مشابه را وارد کن یا حالت «ایده ندارم (پیشنهاد وایرال)» / «فقط با موضوع» را انتخاب کن."
      );
      return;
    }
    if (trimmedUrl && !normalizeReferenceUrl(trimmedUrl)) {
      setError(
        "آدرس لینک واردشده معتبر نیست. یک لینک عمومی مثل یوتیوب، اینستاگرام، تیک‌تاک یا آپارات وارد کن."
      );
      return;
    }
    if (runMode === "topic_only" && !runTopic && !sourceCtx) {
      setError(
        "لطفاً موضوع یا ایده ویدیوی جدیدت را بنویس، یا دکمه «ایده ندارم (پیشنهاد وایرال)» را بزن تا خودم برایت ایده بسازم."
      );
      return;
    }

    const activeEquipment =
      equipmentItems.length > 0 ? equipmentItems : ["گوشی هوشمند", "نور معمولی اتاق"];

    setIsGenerating(true);
    try {
      const resp = await postAiJson<{ blueprint: ProductionBlueprint }>(
        "/api/tadvinbin/production-blueprint",
        {
          mode: runMode,
          formatCategory,
          durationMinutes: effectiveMinutes,
          goalTopic: runTopic,
          referenceUrl: trimmedUrl,
          sourceTitle: sourceCtx?.sourceTitle || "",
          sourceUrl: sourceCtx?.sourceUrl || trimmedUrl,
          styleContext: sourceCtx?.styleContext || "",
          targetDuration: effectiveDurationLabel,
          targetPlatform,
          equipmentItems: activeEquipment,
          gearLevel: activeEquipment.join("، "),
          castContext,
        },
        { timeoutMs: 120_000, contextLabel: "ساخت راهنمای تولید و ایده‌های وایرال" }
      );

      setBlueprints((prev) => [resp.blueprint, ...prev]);
      setActiveId(resp.blueprint.id);
      onNotify(
        runMode === "no_idea"
          ? "ایده‌های وایرال و نقشه کامل تولید از صفر تا صد آماده شد."
          : runMode === "with_reference_link"
          ? "نقشه ضبط و ادیت بر اساس ویدیوی مشابه و ترندها آماده شد."
          : "نقشه ضبط و ادیت قدرتمند از صفر تا صد آماده شد."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "خطا در ساخت راهنمای تولید.");
    } finally {
      setIsGenerating(false);
    }
  }

  async function handleGenerate(e: React.FormEvent) {
    e.preventDefault();
    await generateBlueprint();
  }

  function handleCopyText(text: string, label: string) {
    navigator.clipboard?.writeText(text).then(
      () => onNotify(`${label} کپی شد.`),
      () => onNotify("امکان کپی خودکار در این مرورگر نبود.")
    );
  }

  async function handleAskFollowUp(e: React.FormEvent) {
    e.preventDefault();
    if (!activeBp || !qaInput.trim()) return;
    const question = qaInput.trim();
    setQaError(null);
    setQaLoading(true);
    setQaInput("");

    const userMsg = {
      id: `q-${Date.now()}`,
      role: "user" as const,
      content: question,
      createdAt: new Date().toISOString(),
    };
    const nextHistory = [...(activeBp.qaHistory || []), userMsg];
    setBlueprints((prev) =>
      prev.map((b) => (b.id === activeBp.id ? { ...b, qaHistory: nextHistory } : b))
    );

    try {
      const resp = await postAiJson<{ answer: string }>(
        "/api/tadvinbin/production-qa",
        {
          question,
          blueprint: activeBp,
          history: nextHistory,
          castContext,
        },
        { timeoutMs: 80_000, contextLabel: "پاسخ مشاور تولید" }
      );

      const aiMsg = {
        id: `a-${Date.now()}`,
        role: "assistant" as const,
        content: resp.answer || "پاسخی دریافت نشد.",
        createdAt: new Date().toISOString(),
      };
      setBlueprints((prev) =>
        prev.map((b) =>
          b.id === activeBp.id ? { ...b, qaHistory: [...nextHistory, aiMsg] } : b
        )
      );
    } catch (err) {
      setQaError(err instanceof Error ? err.message : "خطا در دریافت پاسخ.");
    } finally {
      setQaLoading(false);
    }
  }

  const isBridgeActive = activeBp ? activeStyleBridge?.id === `bridge-bp-${activeBp.id}` : false;

  return (
    <div className="space-y-5" data-testid="tb-guide-view">
      {/* Generator Card */}
      <section className="rounded-xl border border-amber-200/[0.09] bg-[#1A1310] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-[#FBF4ED] flex items-center gap-2">
              <BookOpenCheck className="w-5 h-5 text-amber-400" />
              برنامه‌ریزی ضبط و شروع ویدیوی جدید
            </h2>
            <p className="text-xs text-amber-100/60 mt-1 leading-5">
              چه فقط موضوعت را بگویی و چه لینک یک ویدیوی مشابه را بفرستی، تدوین‌بین از قلاب ۳ ثانیه اول تا کات‌های آخر طوری کمکت می‌کند که موقع ادیت با هوش مصنوعی تدوینگر و جذب مخاطب هیچ مشکلی نداشته باشی.
            </p>
            {castContext && (
              <p className="text-[10.5px] text-emerald-300 font-semibold mt-1">
                پروفایل شناخت افراد فعال است و خودکار در راهنمای ضبط و پرامپت‌ها اعمال می‌شود ✓
              </p>
            )}
          </div>
        </div>

        {/* 3-Way Mode Switcher (Phase 1) */}
        <div className="inline-flex flex-wrap gap-1 rounded-xl border border-amber-200/[0.1] bg-[#0E0B0A] p-1 w-full sm:w-auto">
          <button
            type="button"
            data-testid="guide-mode-topic"
            onClick={() => {
              setPlannerMode("topic_only");
              setError(null);
            }}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              plannerMode === "topic_only"
                ? "bg-amber-500 text-[#140D08]"
                : "text-amber-100/70 hover:text-amber-50 hover:bg-amber-100/[0.05]"
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            فقط با موضوع
          </button>
          <button
            type="button"
            data-testid="guide-mode-no-idea"
            onClick={() => {
              setPlannerMode("no_idea");
              setError(null);
            }}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              plannerMode === "no_idea"
                ? "bg-emerald-500 text-[#09150E]"
                : "text-amber-100/70 hover:text-amber-50 hover:bg-amber-100/[0.05]"
            }`}
          >
            <Lightbulb className="w-3.5 h-3.5" />
            ایده ندارم (پیشنهاد وایرال)
          </button>
          <button
            type="button"
            data-testid="guide-mode-link"
            onClick={() => {
              setPlannerMode("with_reference_link");
              setError(null);
            }}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
              plannerMode === "with_reference_link"
                ? "bg-[#D62839] text-white"
                : "text-amber-100/70 hover:text-amber-50 hover:bg-amber-100/[0.05]"
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            با لینک ویدیوی مشابه
          </button>
        </div>

        {sourceCtx && (
          <div className="flex items-start justify-between gap-2 rounded-lg border border-amber-400/35 bg-amber-500/12 px-3 py-2 text-xs">
            <div className="min-w-0">
              <span className="text-amber-300 font-bold block">
                متصل به مرجع: {sourceCtx.sourceTitle}
              </span>
              <span className="text-amber-100/70 text-[11px]">
                سبک و نکات این مرجع به‌صورت خودکار وارد راهنمای تولید جدید می‌شود.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSourceCtx(null)}
              aria-label="حذف مرجع متصل"
              className="p-1 text-amber-200/70 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <form onSubmit={handleGenerate} className="space-y-4">
          {(plannerMode === "with_reference_link" || plannerMode === "no_idea") && (
            <div className="space-y-1.5">
              <label className="text-[11px] font-bold text-amber-200 flex items-center justify-between gap-2">
                <span>
                  {plannerMode === "no_idea"
                    ? "لینک الهام‌بخش اختیاری (اگر ویدیو یا کانالی مد نظرته بذار تا بر اساسش ایده وایرال بسازم):"
                    : "لینک ویدیوی مشابه (یوتیوب، اینستاگرام، تیک‌تاک، آپارات، ویمیو، لینک مستقیم...)"}
                </span>
                {detectedRefPlatform && (
                  <span
                    data-testid="guide-ref-platform-badge"
                    className={`px-2 py-0.5 rounded border text-[10px] font-bold ${detectedRefPlatform.badgeClass}`}
                  >
                    {detectedRefPlatform.label}
                  </span>
                )}
              </label>
              <input
                type="url"
                dir="ltr"
                data-testid="guide-ref-url-input"
                value={referenceUrl}
                onChange={(e) => setReferenceUrl(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=... یا لینک ریلز، تیک‌تاک، آپارات"
                className="w-full rounded-lg border border-amber-400/30 bg-[#0E0B0A] px-3 py-2.5 text-xs text-[#FBF4ED] placeholder:text-amber-100/30 focus:border-amber-400 focus:outline-none"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-amber-100/80 block">
              {plannerMode === "no_idea"
                ? "حوزه یا حال‌وهوای کلی (کاملاً اختیاری — می‌تونی خالی بذاری تا خودم از ترندهای وایرال ایده بسازم):"
                : plannerMode === "with_reference_link"
                ? "موضوع یا تغییری که می‌خواهی در ویدیوی خودت بدهی:"
                : "قرار است در چه زمینه‌ای ویدیو بگیری؟"}
            </label>
            <textarea
              rows={3}
              data-testid="guide-topic-input"
              value={goalTopic}
              onChange={(e) => setGoalTopic(e.target.value)}
              placeholder={
                plannerMode === "no_idea"
                  ? "اختیاری: مثلاً «گیم و طنز با رفیقم»، «ولاگ روزمره»، یا کاملاً خالی بذار تا خودم از ترندهای اینترنت بهترین ایده را پیشنهاد بدهم..."
                  : plannerMode === "with_reference_link"
                  ? "مثال: می‌خوام یک ویدیو شبیه این لینک درباره «بهترین گوشی‌های اقتصادی» ضبط کنم که هم قلاب قوی داشته باشه و هم برای ادیت توی تدوینگر آماده باشه..."
                  : "مثال: قراره یک ویدیو در مورد آموزش عکاسی با گوشی بگیرم؛ از قلاب شروع و نورپردازی تا دیالوگ و نکات ضبط برای ادیت راحت با هوش مصنوعی راهنماییم کن..."
              }
              className="w-full rounded-lg border border-amber-200/[0.12] bg-[#0E0B0A] px-3 py-2.5 text-xs leading-6 text-[#FBF4ED] placeholder:text-amber-100/35 focus:border-amber-400 focus:outline-none"
            />
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {QUICK_TOPIC_IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setGoalTopic(idea)}
                  className="px-2.5 py-1 rounded-md border border-amber-200/[0.09] bg-[#140F0D] hover:bg-amber-500/15 hover:border-amber-400/35 text-[10px] text-amber-100/75 hover:text-amber-100 transition-colors cursor-pointer"
                >
                  {idea.replace(/^می‌خوام یک |می‌خوام یک /, "")}
                </button>
              ))}
            </div>
          </div>

          {/* Phase 3: Format & Duration Selector (YouTube Long 5-40m slider | Short/Reels/Motion 0-5m segmented) */}
          <div className="rounded-xl border border-amber-200/[0.1] bg-[#120E0C] p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11.5px] font-bold text-amber-200">
                مدت زمان و فرمت پیشنهادی ویدیو
              </span>
              <span
                data-testid="guide-duration-display"
                className="px-2.5 py-0.5 rounded-md bg-amber-500/15 border border-amber-400/30 text-[11px] font-bold text-amber-200"
              >
                {effectiveDurationLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 rounded-lg bg-[#0B0807] border border-amber-200/[0.08] p-1">
              <button
                type="button"
                data-testid="guide-format-long"
                onClick={() => {
                  setFormatCategory("youtube_long");
                  if (targetPlatform === "اینستاگرام ریلز" || targetPlatform === "تیک‌تاک") {
                    setTargetPlatform("یوتیوب");
                  }
                }}
                className={`px-3 py-2 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                  formatCategory === "youtube_long"
                    ? "bg-amber-500 text-[#140D08]"
                    : "text-amber-100/70 hover:text-amber-50"
                }`}
              >
                یوتیوب بلند (۵ تا ۴۰ دقیقه)
              </button>
              <button
                type="button"
                data-testid="guide-format-short"
                onClick={() => setFormatCategory("short_video")}
                className={`px-3 py-2 rounded-md text-xs font-bold transition-colors cursor-pointer ${
                  formatCategory === "short_video"
                    ? "bg-[#D62839] text-white"
                    : "text-amber-100/70 hover:text-amber-50"
                }`}
              >
                ویدیوی کوتاه / ریلز / موشن (۰ تا ۵ دقیقه)
              </button>
            </div>

            {formatCategory === "youtube_long" ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] text-amber-100/65">
                  <span>۵ دقیقه</span>
                  <span className="font-bold text-amber-200">{longMinutes} دقیقه</span>
                  <span>۴۰ دقیقه</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={40}
                  step={1}
                  data-testid="guide-long-duration-slider"
                  value={longMinutes}
                  onChange={(e) => setLongMinutes(Number(e.target.value))}
                  className="w-full accent-amber-500 cursor-pointer"
                />
                <div className="flex flex-wrap gap-1.5">
                  {LONG_DURATION_MARKERS.map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setLongMinutes(m)}
                      className={`px-2.5 py-1 rounded-md border text-[10.5px] font-bold cursor-pointer ${
                        longMinutes === m
                          ? "bg-amber-500/25 border-amber-400 text-amber-200"
                          : "bg-[#181210] border-amber-200/[0.09] text-amber-100/70 hover:text-amber-50"
                      }`}
                    >
                      {m} دقیقه
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {SHORT_DURATION_SEGMENTS.map((seg) => (
                    <button
                      key={seg.id}
                      type="button"
                      data-testid={`guide-short-seg-${seg.id}`}
                      onClick={() => setShortMinutes(seg.minutes)}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer ${
                        Math.abs(shortMinutes - seg.minutes) < 0.2
                          ? "bg-[#D62839]/25 border-[#D62839]/60 text-rose-100"
                          : "bg-[#181210] border-amber-200/[0.09] text-amber-100/75 hover:text-white"
                      }`}
                    >
                      {seg.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[10.5px] text-amber-100/60 shrink-0">تنظیم دقیق:</span>
                  <input
                    type="range"
                    min={0.5}
                    max={5}
                    step={0.5}
                    data-testid="guide-short-duration-slider"
                    value={shortMinutes}
                    onChange={(e) => setShortMinutes(Number(e.target.value))}
                    className="flex-1 accent-[#D62839] cursor-pointer"
                  />
                  <span className="text-[11px] font-bold text-rose-200 shrink-0 min-w-[68px] text-left">
                    {formatMinutesFa(shortMinutes, "short_video")}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[10.5px] text-amber-100/55 ml-1">سبک کوتاه:</span>
                  {SHORT_STYLE_TAGS.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => setShortTag(tag)}
                      className={`px-2 py-0.5 rounded border text-[10px] font-semibold cursor-pointer ${
                        shortTag === tag
                          ? "bg-amber-500/20 border-amber-400/50 text-amber-200"
                          : "bg-[#181210] border-amber-200/[0.08] text-amber-100/65 hover:text-amber-50"
                      }`}
                    >
                      {tag}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="pt-1">
              <label className="text-[10.5px] text-amber-100/65 block mb-1">پلتفرم انتشار</label>
              <select
                value={targetPlatform}
                onChange={(e) => setTargetPlatform(e.target.value)}
                className="w-full sm:w-auto min-w-[220px] rounded-lg border border-amber-200/[0.12] bg-[#0E0B0A] px-3 py-2 text-xs text-[#FBF4ED] focus:border-amber-400 focus:outline-none"
              >
                {PLATFORM_OPTIONS.map((p) => (
                  <option key={p} value={p} className="bg-[#1A1310]">
                    پلتفرم: {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Phase 2: Equipment & Filming Conditions (Presets + Manual separate lines) */}
          <div
            data-testid="guide-equipment-panel"
            className="rounded-xl border border-amber-200/[0.1] bg-[#120E0C] p-3.5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11.5px] font-bold text-amber-200 flex items-center gap-1.5">
                <Camera className="w-3.5 h-3.5 text-amber-400" />
                تجهیزات و شرایط فیلمبرداری (هر وسیله در یک خط جداگانه)
              </span>
              <span className="text-[10.5px] text-amber-100/55">
                {equipmentItems.length} مورد ذخیره شده
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {EQUIPMENT_PRESETS.map((preset) => {
                const active = equipmentItems.includes(preset);
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => togglePresetEquipment(preset)}
                    className={`px-2.5 py-1 rounded-md border text-[10.5px] font-semibold cursor-pointer transition-colors ${
                      active
                        ? "bg-emerald-500/20 border-emerald-400/50 text-emerald-200"
                        : "bg-[#181210] border-amber-200/[0.09] text-amber-100/70 hover:text-amber-50 hover:border-amber-300/35"
                    }`}
                  >
                    {active ? "✓ " : "+ "}
                    {preset}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                data-testid="guide-equipment-input"
                value={customEquipInput}
                onChange={(e) => setCustomEquipInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCustomEquipment();
                  }
                }}
                placeholder="وسیله یا شرط دلخواه را تایپ کن (مثلاً: پایه میکروفون بازویی، اتاق کم‌نور...)"
                className="flex-1 rounded-lg border border-amber-200/[0.12] bg-[#0E0B0A] px-3 py-2 text-xs text-[#FBF4ED] placeholder:text-amber-100/35 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="button"
                data-testid="guide-equipment-add-btn"
                onClick={addCustomEquipment}
                disabled={!customEquipInput.trim()}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-45 text-[#140D08] text-xs font-bold cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                افزودن
              </button>
            </div>

            {/* Active items rendered as separate lines */}
            <ul data-testid="guide-equipment-list" className="space-y-1.5">
              {equipmentItems.map((item, idx) => (
                <li
                  key={`${item}-${idx}`}
                  data-testid="guide-equipment-item"
                  className="flex items-center justify-between gap-2 rounded-lg border border-amber-200/[0.08] bg-[#1A1310] px-3 py-2 text-xs text-amber-50/90"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-5 h-5 rounded-md bg-amber-500/15 border border-amber-400/25 text-amber-300 text-[10px] font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    <span className="truncate">{item}</span>
                  </div>
                  <button
                    type="button"
                    aria-label={`حذف ${item}`}
                    onClick={() => removeEquipmentItem(item)}
                    className="p-1 text-amber-100/40 hover:text-red-300 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="submit"
            disabled={isGenerating}
            data-testid="guide-generate-btn"
            className="inline-flex items-center gap-2 rounded-lg bg-[#D62839] hover:bg-[#BE2030] disabled:opacity-50 px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>در حال تحقیق ترندهای وایرال و طراحی نقشه کامل...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>
                  {plannerMode === "no_idea"
                    ? "پیشنهاد ایده وایرال + ساخت نقشه کامل"
                    : "ساخت نقشه تولید صفر تا صد"}
                </span>
              </>
            )}
          </button>
        </form>

        {error && (
          <div className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-200">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
      </section>

      {/* Saved Blueprints Strip */}
      {blueprints.length > 0 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {blueprints.map((bp) => (
            <div
              key={bp.id}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs shrink-0 ${
                bp.id === activeId
                  ? "bg-amber-500/20 border-amber-400/50 text-amber-100 font-bold"
                  : "bg-[#1A1310] border-amber-200/[0.09] text-amber-100/70"
              }`}
            >
              <button
                type="button"
                onClick={() => setActiveId(bp.id)}
                className="cursor-pointer whitespace-nowrap max-w-[200px] truncate"
              >
                {bp.title}
              </button>
              <button
                type="button"
                aria-label="حذف راهنما"
                onClick={() => {
                  const next = blueprints.filter((x) => x.id !== bp.id);
                  setBlueprints(next);
                  if (activeId === bp.id) setActiveId(next[0]?.id ?? null);
                }}
                className="text-amber-100/40 hover:text-red-300 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Active Blueprint View */}
      {!activeBp ? (
        <div className="rounded-xl border border-dashed border-amber-200/[0.14] bg-[#140F0D] p-8 text-center space-y-2">
          <Clapperboard className="w-7 h-7 text-amber-400/60 mx-auto" />
          <p className="text-sm font-semibold text-[#FBF4ED]">
            هنوز راهنمای تولیدی ساخته نشده
          </p>
          <p className="text-xs text-amber-100/55">
            از فرم بالا ایده یا مرجع خودت را بفرست تا کامل‌ترین نقشه فیلمبرداری و تدوین به فارسی ساخته شود.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Header & Actions */}
          <section className="rounded-xl border border-amber-200/[0.09] bg-[#1A1310] p-4 sm:p-5 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                      activeBp.mode === "with_reference_link"
                        ? "bg-[#D62839]/18 border-[#D62839]/40 text-rose-200"
                        : activeBp.mode === "no_idea"
                        ? "bg-emerald-500/18 border-emerald-400/35 text-emerald-200"
                        : "bg-amber-500/18 border-amber-400/35 text-amber-200"
                    }`}
                  >
                    {activeBp.mode === "with_reference_link"
                      ? `الهام از لینک ${
                          activeBp.referencePlatform
                            ? PLATFORM_META[activeBp.referencePlatform].label
                            : "مرجع"
                        }`
                      : activeBp.mode === "no_idea"
                      ? "ایده وایرال از صفر + ترندهای روز"
                      : "بر اساس موضوع جدید (از صفر)"}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-extrabold text-[#FBF4ED]">
                  {activeBp.title}
                </h3>
                <p className="text-xs text-amber-100/75 leading-6">{activeBp.conceptSummary}</p>
                {activeBp.referenceAccessNote && (
                  <p className="text-[11px] text-amber-200/75 bg-amber-500/10 border border-amber-400/20 rounded-lg px-2.5 py-1.5 leading-5">
                    {activeBp.referenceAccessNote}
                  </p>
                )}
                <div className="flex flex-wrap gap-2 text-[11px] text-amber-200/80 pt-1">
                  <span>مخاطب: {activeBp.targetAudience}</span>
                  <span>•</span>
                  <span>مدت ویدیو: {activeBp.estimatedDuration}</span>
                  <span>•</span>
                  <span>زمان ضبط: {activeBp.estimatedShootTime}</span>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onSetActiveStyleBridge(bridgeFromBlueprint(activeBp));
                    onNotify("این نقشه تولید به عنوان مرجع فعال هوش مصنوعی تدوینگر ثبت شد.");
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-bold cursor-pointer ${
                    isBridgeActive
                      ? "bg-amber-500 text-[#140D08]"
                      : "bg-amber-500/18 hover:bg-amber-500/28 border border-amber-400/35 text-amber-200"
                  }`}
                >
                  <BookmarkCheck className="w-3.5 h-3.5" />
                  {isBridgeActive ? "مرجع فعال AI" : "تنظیم مرجع فعال AI"}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onSendPromptToEditor(activeBp.editorAiPrompt, bridgeFromBlueprint(activeBp))
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-[11px] font-bold bg-[#D62839] hover:bg-[#BE2030] text-white cursor-pointer"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  ارسال پرامپت به تدوینگر
                </button>
              </div>
            </div>
          </section>

          {/* Phase 4: Viral Trends Insight (with web search sources) */}
          {activeBp.viralTrendsInsight && (
            <section
              data-testid="guide-viral-trends"
              className="rounded-xl border border-emerald-400/25 bg-[#121A16] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-emerald-300 flex items-center gap-1.5">
                  <Flame className="w-4 h-4 text-emerald-400" />
                  تحلیل ترندهای وایرال فضای مجازی
                </h4>
                {activeBp.viralTrendsInsight.sources &&
                  activeBp.viralTrendsInsight.sources.length > 0 && (
                    <span className="text-[10.5px] text-emerald-200/75">
                      مستند به {activeBp.viralTrendsInsight.sources.length} منبع وب
                    </span>
                  )}
              </div>
              <p className="text-xs text-emerald-50/90 leading-6">
                {activeBp.viralTrendsInsight.summary}
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-[11.5px]">
                {activeBp.viralTrendsInsight.trendingFormats.length > 0 && (
                  <div className="rounded-lg border border-emerald-300/15 bg-[#0E1511] p-2.5 space-y-1">
                    <span className="font-bold text-emerald-300 block">فرمت‌های داغ:</span>
                    {activeBp.viralTrendsInsight.trendingFormats.map((t, i) => (
                      <p key={i} className="text-emerald-50/85 leading-5">• {t}</p>
                    ))}
                  </div>
                )}
                {activeBp.viralTrendsInsight.audienceTriggers.length > 0 && (
                  <div className="rounded-lg border border-emerald-300/15 bg-[#0E1511] p-2.5 space-y-1">
                    <span className="font-bold text-amber-300 block">محرک‌های تعامل:</span>
                    {activeBp.viralTrendsInsight.audienceTriggers.map((t, i) => (
                      <p key={i} className="text-amber-50/85 leading-5">• {t}</p>
                    ))}
                  </div>
                )}
                {activeBp.viralTrendsInsight.adaptationTips.length > 0 && (
                  <div className="rounded-lg border border-emerald-300/15 bg-[#0E1511] p-2.5 space-y-1">
                    <span className="font-bold text-cyan-300 block">بومی‌سازی برای ما:</span>
                    {activeBp.viralTrendsInsight.adaptationTips.map((t, i) => (
                      <p key={i} className="text-cyan-50/85 leading-5">• {t}</p>
                    ))}
                  </div>
                )}
              </div>
              {activeBp.viralTrendsInsight.sources &&
                activeBp.viralTrendsInsight.sources.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {activeBp.viralTrendsInsight.sources.map((src, i) => (
                      <a
                        key={`${src.url}-${i}`}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-emerald-300/25 bg-[#0E1511] hover:bg-emerald-500/15 text-[10.5px] text-emerald-200 transition-colors"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span className="max-w-[190px] truncate">{src.title}</span>
                      </a>
                    ))}
                  </div>
                )}
            </section>
          )}

          {/* Phase 4: Viral Idea Concepts with 1-click Build Blueprint */}
          {activeBp.ideaConcepts && activeBp.ideaConcepts.length > 0 && (
            <section
              data-testid="guide-idea-concepts"
              className="rounded-xl border border-amber-400/25 bg-[#1B1410] p-4 space-y-3"
            >
              <h4 className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
                <Lightbulb className="w-4 h-4 text-amber-400" />
                ایده‌های وایرال پیشنهادی (با یک کلیک نقشه کامل هر ایده را بساز)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeBp.ideaConcepts.map((idea, idx) => (
                  <div
                    key={`${idea.title}-${idx}`}
                    className="rounded-lg border border-amber-200/[0.1] bg-[#120E0C] p-3 flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h5 className="text-xs font-extrabold text-[#FBF4ED] leading-5">
                          {idea.title}
                        </h5>
                        <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/35 text-[10px] font-bold text-emerald-200 shrink-0 tabular-nums">
                          {idea.viralScore}٪ وایرال
                        </span>
                      </div>
                      <p className="text-[11px] text-amber-200/80">
                        فرمت: {idea.format} • مدت پیشنهادی: {idea.suggestedDuration}
                      </p>
                      <p className="text-[11.5px] text-amber-50/85 leading-5">{idea.angle}</p>
                      <p className="text-[11px] text-emerald-200/85 bg-emerald-500/10 border border-emerald-400/20 rounded px-2 py-1">
                        قلاب: «{idea.hookPreview}»
                      </p>
                      <p className="text-[10.5px] text-amber-100/60 leading-5">
                        دلیل وایرال شدن: {idea.whyTrending}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => {
                        setGoalTopic(`${idea.title} — ${idea.angle}`);
                        setPlannerMode("topic_only");
                        void generateBlueprint({
                          mode: "topic_only",
                          goalTopic: `${idea.title} — ${idea.angle} (قلاب: ${idea.hookPreview})`,
                        });
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-[11px] font-bold text-amber-200 cursor-pointer disabled:opacity-50"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      ساخت نقشه کامل برای این ایده
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Phase 4: Cast Personalization Notes */}
          {activeBp.castPersonalizationNotes && activeBp.castPersonalizationNotes.length > 0 && (
            <section className="rounded-xl border border-cyan-400/25 bg-[#10181B] p-4 space-y-2">
              <h4 className="text-sm font-bold text-cyan-300 flex items-center gap-1.5">
                <Users className="w-4 h-4" />
                شخصی‌سازی ویژه بر اساس شخصیت و رفتار افراد حاضر
              </h4>
              <ul className="space-y-1.5 text-xs text-cyan-50/90 leading-6">
                {activeBp.castPersonalizationNotes.map((n, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-cyan-400 shrink-0 mt-1" />
                    <span>{n}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {/* Hooks + Equipment */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="rounded-xl border border-amber-200/[0.09] bg-[#1A1310] p-4 space-y-2.5">
              <h4 className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" />
                ۳ پیشنهاد قلاب (۳ ثانیه اول)
              </h4>
              <ol className="space-y-2">
                {activeBp.hookOptions.map((h, i) => (
                  <li
                    key={i}
                    className="rounded-lg bg-[#140F0D] border border-amber-200/[0.07] p-2.5 text-xs text-amber-50/90 leading-6"
                  >
                    <span className="font-bold text-amber-400 ml-1.5">{i + 1}.</span>
                    {h}
                  </li>
                ))}
              </ol>
            </section>

            <section className="rounded-xl border border-amber-200/[0.09] bg-[#1A1310] p-4 space-y-2.5">
              <h4 className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
                <Camera className="w-4 h-4" />
                تجهیزات، نور و تنظیمات ضبط
              </h4>
              <ul className="space-y-2">
                {activeBp.equipmentAndSetup.map((eq, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 rounded-lg bg-[#140F0D] border border-amber-200/[0.07] p-2.5 text-xs text-amber-50/90 leading-6"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-1" />
                    <span>{eq}</span>
                  </li>
                ))}
              </ul>
            </section>
          </div>

          {/* Scene-by-scene Blueprint */}
          <section className="rounded-xl border border-amber-200/[0.09] bg-[#1A1310] p-4 space-y-3">
            <h4 className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
              <Film className="w-4 h-4" />
              فیلمنامه و بخش‌های ویدیو (از قلاب تا جمع‌بندی)
            </h4>
            <div className="space-y-3">
              {activeBp.scenes.map((sc, idx) => {
                const secType = inferSceneSectionType(
                  sc.sectionType,
                  sc.title,
                  idx,
                  activeBp.scenes.length
                );
                const secMeta = SCENE_SECTION_META[secType];
                return (
                  <div
                    key={sc.index}
                    className="rounded-lg border border-amber-200/[0.08] bg-[#140F0D] p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2 py-0.5 rounded border text-[10px] font-bold ${secMeta.badgeClass}`}
                        >
                          {secMeta.label}
                        </span>
                        <span className="text-xs font-bold text-[#FBF4ED]">
                          بخش {sc.index}: {sc.title}
                        </span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 font-mono-num text-[11px]">
                        {sc.timeRange}
                      </span>
                    </div>
                    <p className="text-xs text-amber-50/85 leading-6">
                      <span className="text-amber-300/90 font-semibold">چه بگیریم: </span>
                      {sc.whatToFilm}
                    </p>
                    {sc.spokenLine && (
                      <p className="text-xs text-amber-50/85 leading-6 bg-[#1F1713] rounded-md px-2.5 py-1.5 border border-amber-200/[0.06]">
                        <span className="text-emerald-300 font-semibold">دیالوگ پیشنهادی: </span>«{sc.spokenLine}»
                      </p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-amber-100/70">
                      <div>
                        <span className="text-amber-300/80 font-semibold">دوربین: </span>
                        {sc.cameraNote}
                      </div>
                      <div>
                        <span className="text-amber-300/80 font-semibold">متن روی تصویر: </span>
                        {sc.onScreenText}
                      </div>
                      <div>
                        <span className="text-amber-300/80 font-semibold">صدا و افکت: </span>
                        {sc.sfxNote}
                      </div>
                    </div>
                    {sc.aiEditTip && (
                      <p className="text-[11px] text-amber-200/90 bg-amber-500/10 border border-amber-400/20 rounded-md px-2.5 py-1.5 leading-5 flex items-start gap-1.5">
                        <Cpu className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <span>
                          <strong className="font-bold">نکته ضبط برای ادیت AI تدوینگر: </strong>
                          {sc.aiEditTip}
                        </span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* AI Edit Prep & Audience Retention Cards */}
          {((activeBp.aiEditPrepTips && activeBp.aiEditPrepTips.length > 0) ||
            (activeBp.audienceRetentionTips && activeBp.audienceRetentionTips.length > 0)) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {activeBp.aiEditPrepTips && activeBp.aiEditPrepTips.length > 0 && (
                <section
                  data-testid="guide-ai-edit-prep"
                  className="rounded-xl border border-amber-400/25 bg-[#1D1510] p-4 space-y-2.5"
                >
                  <h4 className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
                    <Cpu className="w-4 h-4" />
                    آماده‌سازی ضبط برای ادیت بی‌دردسر در تدوینگر
                  </h4>
                  <ul className="space-y-2">
                    {activeBp.aiEditPrepTips.map((tip, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 rounded-lg bg-[#140F0D] border border-amber-200/[0.07] p-2.5 text-xs text-amber-50/90 leading-6"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-1" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {activeBp.audienceRetentionTips && activeBp.audienceRetentionTips.length > 0 && (
                <section className="rounded-xl border border-emerald-400/20 bg-[#141A15] p-4 space-y-2.5">
                  <h4 className="text-sm font-bold text-emerald-300 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4" />
                    رازهای جذب و نگه داشتن مخاطب تا پایان
                  </h4>
                  <ul className="space-y-2">
                    {activeBp.audienceRetentionTips.map((tip, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 rounded-lg bg-[#101511] border border-emerald-200/[0.08] p-2.5 text-xs text-emerald-50/90 leading-6"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-1" />
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </div>
          )}

          {/* Mistakes to avoid */}
          {activeBp.avoidMistakes && activeBp.avoidMistakes.length > 0 && (
            <section className="rounded-xl border border-rose-400/25 bg-[#1C1212] p-4 space-y-2">
              <h4 className="text-sm font-bold text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4" />
                اشتباهات رایج که ضبط یا ادیت را خراب می‌کند
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {activeBp.avoidMistakes.map((m, i) => (
                  <p
                    key={i}
                    className="rounded-lg bg-[#130D0D] border border-rose-300/15 px-3 py-2 text-xs text-rose-100/85 leading-6"
                  >
                    • {m}
                  </p>
                ))}
              </div>
            </section>
          )}

          {/* Editing Plan & Checklist */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <section className="rounded-xl border border-amber-200/[0.09] bg-[#1A1310] p-4 space-y-2.5">
              <h4 className="text-sm font-bold text-amber-300">نقشه تدوین بعد از ضبط</h4>
              <div className="space-y-2 text-xs text-amber-50/85">
                <p><span className="text-amber-300 font-semibold">ریتم و کات: </span>{activeBp.editingPlan.pacing}</p>
                <p><span className="text-amber-300 font-semibold">ترنزیشن: </span>{activeBp.editingPlan.transitions}</p>
                <p><span className="text-amber-300 font-semibold">صدا و موزیک: </span>{activeBp.editingPlan.audioMusic}</p>
                <p><span className="text-amber-300 font-semibold">رنگ و نور: </span>{activeBp.editingPlan.colorMood}</p>
                <p><span className="text-amber-300 font-semibold">زیرنویس و فونت: </span>{activeBp.editingPlan.subtitlesFont}</p>
              </div>
            </section>

            <section className="rounded-xl border border-amber-200/[0.09] bg-[#1A1310] p-4 space-y-2.5">
              <h4 className="text-sm font-bold text-amber-300">چک‌لیست و ایده‌های خلاقانه</h4>
              <ul className="space-y-1.5 text-xs text-amber-50/85">
                {activeBp.filmingChecklist.map((c, i) => (
                  <li key={`chk-${i}`} className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-1" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
              {activeBp.creativeUpgrades.length > 0 && (
                <div className="pt-2 border-t border-amber-200/[0.08] space-y-1.5">
                  <span className="text-[11px] font-bold text-emerald-300 block">
                    پیشنهاد برای متمایز شدن از مرجع:
                  </span>
                  {activeBp.creativeUpgrades.map((u, i) => (
                    <p key={`upg-${i}`} className="text-xs text-emerald-100/80 leading-5">
                      • {u}
                    </p>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Phase 4: B-roll Shot List & Auto-Cut Markers for Tadvin-gar */}
          {((activeBp.brollAndShotList && activeBp.brollAndShotList.length > 0) ||
            (activeBp.autoCutMarkers && activeBp.autoCutMarkers.length > 0)) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {activeBp.brollAndShotList && activeBp.brollAndShotList.length > 0 && (
                <section className="rounded-xl border border-amber-200/[0.09] bg-[#1A1310] p-4 space-y-2.5">
                  <h4 className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
                    <Camera className="w-4 h-4" />
                    لیست نماهای مکمل (B-roll) برای ضبط جداگانه
                  </h4>
                  <ul className="space-y-1.5 text-xs text-amber-50/90 leading-6">
                    {activeBp.brollAndShotList.map((shot, i) => (
                      <li
                        key={i}
                        className="flex items-start gap-2 rounded-lg bg-[#140F0D] border border-amber-200/[0.07] px-2.5 py-2"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-1" />
                        <span>{shot}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {activeBp.autoCutMarkers && activeBp.autoCutMarkers.length > 0 && (
                <section className="rounded-xl border border-rose-400/25 bg-[#1B1313] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-rose-200 flex items-center gap-1.5">
                      <Scissors className="w-4 h-4 text-rose-400" />
                      نشانگرهای برش و افکت برای تدوینگر AI
                    </h4>
                    <button
                      type="button"
                      onClick={() =>
                        onSendPromptToEditor(
                          `${activeBp.editorAiPrompt}\n\nنقاط برش:\n${activeBp.autoCutMarkers!
                            .map((m) => `[${m.timeRange}] ${m.action} (${m.effectOrSfx})`)
                            .join("\n")}`,
                          bridgeFromBlueprint(activeBp)
                        )
                      }
                      className="px-2.5 py-1 rounded-md bg-[#D62839] hover:bg-[#BE2030] text-[10.5px] font-bold text-white cursor-pointer"
                    >
                      اجرا در تدوینگر
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {activeBp.autoCutMarkers.map((mk, i) => (
                      <div
                        key={i}
                        className="rounded-lg bg-[#130D0D] border border-rose-300/15 px-2.5 py-2 text-[11.5px] space-y-0.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="font-bold text-rose-100">{mk.action}</span>
                          <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-200 font-mono-num text-[10.5px]" dir="ltr">
                            {mk.timeRange}
                          </span>
                        </div>
                        <p className="text-amber-200/80 text-[10.5px]">
                          افکت/صدا: {mk.effectOrSfx} {mk.reason ? `• ${mk.reason}` : ""}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Phase 4: Title & Thumbnail Concepts + SEO/Hashtags/Chapters */}
          {((activeBp.titleAndThumbnailIdeas && activeBp.titleAndThumbnailIdeas.length > 0) ||
            activeBp.seoAndHashtags) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {activeBp.titleAndThumbnailIdeas &&
                activeBp.titleAndThumbnailIdeas.length > 0 && (
                  <section className="rounded-xl border border-amber-200/[0.09] bg-[#1A1310] p-4 space-y-2.5">
                    <h4 className="text-sm font-bold text-amber-300">
                      پیشنهاد تیتر پرکلیک و طرح کاور/تامبنیل
                    </h4>
                    <div className="space-y-2">
                      {activeBp.titleAndThumbnailIdeas.map((item, i) => (
                        <div
                          key={i}
                          className="rounded-lg bg-[#140F0D] border border-amber-200/[0.08] p-2.5 space-y-1 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-bold text-[#FBF4ED]">{item.title}</p>
                            <button
                              type="button"
                              onClick={() => handleCopyText(item.title, "تیتر")}
                              className="p-1 text-amber-200/60 hover:text-amber-200 cursor-pointer shrink-0"
                              aria-label="کپی تیتر"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                          {item.coverText && (
                            <p className="text-[11px] text-amber-300">
                              متن روی کاور: «{item.coverText}»
                            </p>
                          )}
                          <p className="text-[11px] text-amber-100/70 leading-5">
                            ایده بصری: {item.visualConcept}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                )}

              {activeBp.seoAndHashtags && (
                <section className="rounded-xl border border-amber-200/[0.09] bg-[#1A1310] p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-amber-300 flex items-center gap-1.5">
                      <Hash className="w-4 h-4" />
                      سئو، توضیحات، هشتگ و فصل‌بندی
                    </h4>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(
                          [
                            activeBp.seoAndHashtags?.descriptionHook || "",
                            (activeBp.seoAndHashtags?.chapters || []).join("\n"),
                            (activeBp.seoAndHashtags?.hashtags || []).join(" "),
                          ]
                            .filter(Boolean)
                            .join("\n\n"),
                          "بسته توضیحات و هشتگ‌ها"
                        )
                      }
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-500/15 hover:bg-amber-500/25 text-[10.5px] font-bold text-amber-200 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      کپی همه
                    </button>
                  </div>
                  {activeBp.seoAndHashtags.descriptionHook && (
                    <p className="text-xs text-amber-50/90 leading-6 bg-[#140F0D] border border-amber-200/[0.07] rounded-lg p-2.5">
                      {activeBp.seoAndHashtags.descriptionHook}
                    </p>
                  )}
                  {activeBp.seoAndHashtags.hashtags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {activeBp.seoAndHashtags.hashtags.map((h, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded bg-amber-500/12 border border-amber-400/25 text-[10.5px] text-amber-200"
                        >
                          {h}
                        </span>
                      ))}
                    </div>
                  )}
                  {activeBp.seoAndHashtags.chapters.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <span className="text-[11px] font-bold text-amber-200/80 block">
                        فصل‌بندی (Chapters):
                      </span>
                      <div className="rounded-lg bg-[#140F0D] border border-amber-200/[0.07] p-2 space-y-0.5 text-[11px] text-amber-100/80">
                        {activeBp.seoAndHashtags.chapters.map((ch, i) => (
                          <p key={i}>{ch}</p>
                        ))}
                      </div>
                    </div>
                  )}
                </section>
              )}
            </div>
          )}

          {/* Dedicated Follow-up Q&A */}
          <section className="rounded-xl border border-amber-200/[0.09] bg-[#1A1310] p-4 space-y-3">
            <h4 className="text-sm font-bold text-[#FBF4ED] flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-amber-400" />
              گفت‌وگو و سؤال اضافه درباره این نقشه تولید
            </h4>
            <p className="text-[11px] text-amber-100/55">
              مثلاً بپرس: «اگر فقط گوشی داشتم نور رو چجوری تنظیم کنم؟»، «قلاب دوم رو خنده‌دارتر بنویس» یا «اگر ویدیو رو برای آپارات بگیرم چی تغییر می‌کنه؟»
            </p>

            {(activeBp.qaHistory || []).length > 0 && (
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {activeBp.qaHistory.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-lg p-3 text-xs leading-6 whitespace-pre-wrap ${
                      m.role === "user"
                        ? "bg-amber-500/15 border border-amber-400/30 text-amber-50 mr-6"
                        : "bg-[#140F0D] border border-amber-200/[0.08] text-amber-50/90 ml-6"
                    }`}
                  >
                    {m.content}
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleAskFollowUp} className="flex gap-2">
              <input
                type="text"
                value={qaInput}
                onChange={(e) => setQaInput(e.target.value)}
                placeholder="سؤالت درباره این راهنما را بنویس..."
                className="flex-1 rounded-lg border border-amber-200/[0.12] bg-[#0E0B0A] px-3 py-2 text-xs text-[#FBF4ED] placeholder:text-amber-100/35 focus:border-amber-400 focus:outline-none"
              />
              <button
                type="submit"
                disabled={qaLoading || !qaInput.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-[#140D08] text-xs font-bold cursor-pointer shrink-0"
              >
                {qaLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                ارسال
              </button>
            </form>

            {qaError && (
              <p className="text-[11px] text-red-300">{qaError}</p>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
