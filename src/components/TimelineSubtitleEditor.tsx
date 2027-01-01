import { useMemo, useState } from "react";
import {
  Check,
  Download,
  Plus,
  Scissors,
  Sparkles,
  Subtitles,
  Trash2,
  Type,
  X,
} from "lucide-react";
import { FONT_FAMILY_PRESETS } from "../data/presets";
import type { OverlayAnimationId, TextOverlay, TextStyleId } from "../types/editor";
import { downloadSrtFile } from "../utils/srt";
import { formatCompactClock } from "../utils/time";

interface TimelineSubtitleEditorProps {
  textOverlays: TextOverlay[];
  selectedTextId: string | null;
  playheadTime: number;
  duration: number;
  onSelectText: (id: string) => void;
  onSeek: (time: number) => void;
  onUpdateText: (id: string, patch: Partial<TextOverlay>) => void;
  onAddText?: (overlay: TextOverlay) => void;
  onDeleteText?: (id: string) => void;
  onOpenAutoSubtitles?: () => void;
  onClose: () => void;
}

const TYPING_STYLES: Array<{ id: OverlayAnimationId; label: string; hint: string }> = [
  { id: "word_by_word", label: "کلمه‌به‌کلمه", hint: "مثل ریلز وایرال کلمه به کلمه می‌آید" },
  { id: "typewriter", label: "تایپ‌رایتر", hint: "حرف‌به‌حرف تایپ می‌شود" },
  { id: "pop", label: "پاپ پرانرژی", hint: "ورود ضربه‌ای سریع" },
  { id: "fade", label: "محو نرم", hint: "ظاهر شدن آرام و سینمایی" },
  { id: "slide_up", label: "از پایین", hint: "بالا آمدن روان زیرنویس" },
];

const VISUAL_STYLES: Array<{ id: TextStyleId; label: string }> = [
  { id: "subtitle", label: "زیرنویس تمیز" },
  { id: "bold_pop", label: "بولد وایرال" },
  { id: "glass_card", label: "کارت شیشه‌ای" },
  { id: "neon_glow", label: "نئون درخشان" },
  { id: "breaking_news", label: "زیرنویس خبری" },
  { id: "text_3d", label: "سه‌بعدی" },
  { id: "outlined_shadow", label: "دورخط برجسته" },
];

const COLOR_SWATCHES = ["#FFFFFF", "#FBBF24", "#34D399", "#38BDF8", "#FB7185", "#F97316"];

export function TimelineSubtitleEditor({
  textOverlays,
  selectedTextId,
  playheadTime,
  duration,
  onSelectText,
  onSeek,
  onUpdateText,
  onAddText,
  onDeleteText,
  onOpenAutoSubtitles,
  onClose,
}: TimelineSubtitleEditorProps) {
  const [newWord, setNewWord] = useState("");
  const [appliedAllFlash, setAppliedAllFlash] = useState(false);

  const safeDuration = Math.max(1, duration || 60);
  const sorted = useMemo(
    () => [...textOverlays].sort((a, b) => a.start - b.start),
    [textOverlays]
  );

  const activeCue = useMemo(() => {
    if (selectedTextId) {
      const exact = sorted.find((t) => t.id === selectedTextId);
      if (exact) return exact;
    }
    const atPlayhead = sorted.find((t) => playheadTime >= t.start && playheadTime <= t.end);
    return atPlayhead || sorted[0] || null;
  }, [sorted, selectedTextId, playheadTime]);

  const faFonts = useMemo(() => FONT_FAMILY_PRESETS.filter((f) => f.lang === "fa"), []);

  const words = useMemo(() => {
    if (!activeCue) return [];
    return activeCue.text.trim().split(/\s+/).filter(Boolean);
  }, [activeCue]);

  const handleAddCue = () => {
    if (!onAddText) return;
    const start = Math.max(0, Math.min(safeDuration - 0.6, Number(playheadTime.toFixed(1))));
    const end = Math.min(safeDuration, Number((start + 2.5).toFixed(1)));
    const cue: TextOverlay = {
      id: `sub-${Date.now()}-${Math.floor(Math.random() * 999)}`,
      start,
      end: Math.max(start + 0.5, end),
      text: "متن زیرنویس جدید",
      style: activeCue?.style || "subtitle",
      x: 0.5,
      y: activeCue?.y ?? 0.84,
      scale: activeCue?.scale ?? 1,
      customColor: activeCue?.customColor || "#FFFFFF",
      fontFamily: activeCue?.fontFamily || faFonts[0]?.cssFamily,
      animIn: activeCue?.animIn || "word_by_word",
      animOut: activeCue?.animOut || "fade",
    };
    onAddText(cue);
    onSelectText(cue.id);
  };

  const handleSplitCue = (cue: TextOverlay) => {
    if (!onAddText) return;
    const midTime = Number(((cue.start + cue.end) / 2).toFixed(2));
    if (midTime <= cue.start + 0.3 || midTime >= cue.end - 0.3) return;
    const tokens = cue.text.trim().split(/\s+/).filter(Boolean);
    const splitIdx = Math.max(1, Math.ceil(tokens.length / 2));
    const firstText = tokens.slice(0, splitIdx).join(" ") || cue.text;
    const secondText = tokens.slice(splitIdx).join(" ") || cue.text;

    onUpdateText(cue.id, { end: midTime, text: firstText });
    const nextCue: TextOverlay = {
      ...cue,
      id: `sub-${Date.now()}-b`,
      start: midTime,
      end: cue.end,
      text: secondText,
    };
    onAddText(nextCue);
    onSelectText(nextCue.id);
  };

  const handleRemoveWord = (wordIndex: number) => {
    if (!activeCue) return;
    const next = words.filter((_, i) => i !== wordIndex).join(" ");
    onUpdateText(activeCue.id, { text: next || " " });
  };

  const handleAppendWord = () => {
    if (!activeCue) return;
    const trimmed = newWord.trim();
    if (!trimmed) return;
    const next = [...words, trimmed].join(" ");
    onUpdateText(activeCue.id, { text: next });
    setNewWord("");
  };

  const handleApplyStyleToAll = () => {
    if (!activeCue) return;
    const stylePatch: Partial<TextOverlay> = {
      style: activeCue.style,
      animIn: activeCue.animIn || "word_by_word",
      fontFamily: activeCue.fontFamily,
      customColor: activeCue.customColor,
      scale: activeCue.scale,
      y: activeCue.y,
    };
    for (const item of sorted) {
      if (item.id !== activeCue.id) {
        onUpdateText(item.id, stylePatch);
      }
    }
    setAppliedAllFlash(true);
    window.setTimeout(() => setAppliedAllFlash(false), 1600);
  };

  return (
    <div
      dir="rtl"
      data-testid="timeline-subtitle-editor"
      className="bg-[#150F0D] border-b border-amber-400/25 px-2.5 py-2 text-[11px] text-[#FBF4ED] space-y-2 max-h-[270px] overflow-y-auto timeline-scroll"
    >
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 text-amber-200 font-extrabold">
          <Subtitles className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          <span>زیرنویس‌های هوشمند تایم‌لاین ({sorted.length})</span>
        </div>
        <div className="flex flex-wrap items-center gap-1">
          {onAddText && (
            <button
              type="button"
              data-testid="sub-editor-add-btn"
              onClick={handleAddCue}
              className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-amber-400 hover:bg-amber-300 text-[#140D08] text-[10.5px] font-black cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3 h-3" />
              زیرنویس جدید
            </button>
          )}
          {onOpenAutoSubtitles && (
            <button
              type="button"
              onClick={onOpenAutoSubtitles}
              className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-sky-500/18 hover:bg-sky-500/28 border border-sky-400/35 text-sky-200 text-[10px] font-bold cursor-pointer whitespace-nowrap"
            >
              <Sparkles className="w-3 h-3" />
              تولید هوشمند
            </button>
          )}
          {sorted.length > 0 && (
            <button
              type="button"
              onClick={() => downloadSrtFile(sorted, "subtitles-fa.srt")}
              className="inline-flex items-center gap-1 h-6 px-2 rounded-md bg-white/[0.07] hover:bg-white/[0.14] border border-white/10 text-amber-100 text-[10px] font-semibold cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3 h-3" />
              خروجی SRT
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="بستن ویرایشگر زیرنویس"
            className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-white/[0.06] hover:bg-rose-500/25 text-amber-100/70 hover:text-rose-200 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {sorted.length === 0 ? (
        <div className="rounded-lg bg-[#0E0B0A] border border-amber-200/[0.1] px-3 py-3 flex flex-wrap items-center justify-between gap-2 text-amber-100/70">
          <span>هنوز زیرنویسی روی تایم‌لاین نیست. با «تولید هوشمند» یا «زیرنویس جدید» شروع کن.</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-2">
          {/* Cue List */}
          <div className="lg:col-span-5 max-h-[170px] overflow-y-auto timeline-scroll space-y-1 pl-1">
            {sorted.map((cue, idx) => {
              const isSelected = activeCue?.id === cue.id;
              return (
                <div
                  key={cue.id}
                  onClick={() => {
                    onSelectText(cue.id);
                    onSeek(cue.start);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      onSelectText(cue.id);
                      onSeek(cue.start);
                    }
                  }}
                  className={`rounded-lg px-2 py-1.5 flex items-center justify-between gap-1.5 border cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-amber-500/18 border-amber-400/55 text-[#FBF4ED]"
                      : "bg-[#110C0A] border-white/[0.07] text-amber-100/75 hover:border-amber-300/30"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-[9.5px] font-mono-num text-amber-300/85">
                      <span>#{idx + 1}</span>
                      <span>
                        {formatCompactClock(cue.start)} → {formatCompactClock(cue.end)}
                      </span>
                    </div>
                    <div className="truncate text-[11px] font-medium mt-0.5">
                      {cue.text.trim() || "(خالی)"}
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {onAddText && (
                      <button
                        type="button"
                        title="تقسیم زیرنویس به دو بخش"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleSplitCue(cue);
                        }}
                        className="w-6 h-6 rounded hover:bg-white/10 flex items-center justify-center text-amber-200/80 cursor-pointer"
                      >
                        <Scissors className="w-3 h-3" />
                      </button>
                    )}
                    {onDeleteText && (
                      <button
                        type="button"
                        title="حذف زیرنویس"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteText(cue.id);
                        }}
                        className="w-6 h-6 rounded hover:bg-rose-500/25 flex items-center justify-center text-rose-300 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active Cue Editor */}
          {activeCue && (
            <div className="lg:col-span-7 rounded-xl bg-[#110C0A] border border-amber-200/[0.12] p-2 space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  type="text"
                  data-testid="sub-editor-text-input"
                  value={activeCue.text}
                  onChange={(e) => onUpdateText(activeCue.id, { text: e.target.value })}
                  placeholder="متن زیرنویس را اینجا ویرایش کنید..."
                  className="flex-1 min-w-[160px] h-7 px-2 rounded-md bg-[#1B1411] border border-amber-200/20 text-[#FBF4ED] text-[11px] focus:outline-none focus:border-amber-400"
                />
                <label className="inline-flex items-center gap-1 text-[10px] text-amber-100/65 shrink-0">
                  شروع:
                  <input
                    type="number"
                    step={0.1}
                    min={0}
                    max={Math.max(0, activeCue.end - 0.3)}
                    value={Number(activeCue.start.toFixed(1))}
                    onChange={(e) =>
                      onUpdateText(activeCue.id, {
                        start: Math.max(0, Math.min(activeCue.end - 0.3, Number(e.target.value) || 0)),
                      })
                    }
                    className="w-12 h-7 px-1 rounded bg-[#1B1411] border border-white/15 font-mono-num text-white text-[10px]"
                  />
                </label>
                <label className="inline-flex items-center gap-1 text-[10px] text-amber-100/65 shrink-0">
                  پایان:
                  <input
                    type="number"
                    step={0.1}
                    min={activeCue.start + 0.3}
                    max={safeDuration}
                    value={Number(activeCue.end.toFixed(1))}
                    onChange={(e) =>
                      onUpdateText(activeCue.id, {
                        end: Math.max(
                          activeCue.start + 0.3,
                          Math.min(safeDuration, Number(e.target.value) || safeDuration)
                        ),
                      })
                    }
                    className="w-12 h-7 px-1 rounded bg-[#1B1411] border border-white/15 font-mono-num text-white text-[10px]"
                  />
                </label>
              </div>

              {/* Word-level chips: click X to remove a word, or append a word */}
              <div className="flex flex-wrap items-center gap-1">
                <span className="inline-flex items-center gap-1 text-[9.5px] text-amber-200/75 ml-1">
                  <Type className="w-3 h-3" />
                  کلمات:
                </span>
                {words.map((w, i) => (
                  <button
                    key={`${w}-${i}`}
                    type="button"
                    title="حذف این کلمه"
                    onClick={() => handleRemoveWord(i)}
                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white/[0.06] hover:bg-rose-500/25 border border-white/10 hover:border-rose-400/40 text-[10px] text-amber-50 cursor-pointer transition-colors"
                  >
                    <span>{w}</span>
                    <X className="w-2.5 h-2.5 opacity-60" />
                  </button>
                ))}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAppendWord();
                  }}
                  className="inline-flex items-center gap-1"
                >
                  <input
                    type="text"
                    value={newWord}
                    onChange={(e) => setNewWord(e.target.value)}
                    placeholder="+ کلمه"
                    aria-label="افزودن کلمه جدید"
                    className="w-20 h-6 px-1.5 rounded bg-[#1B1411] border border-dashed border-amber-300/35 text-[10px] text-white placeholder:text-amber-100/40"
                  />
                </form>
              </div>

              {/* Typing Style, Visual Style, Font, Color, Position & Apply All */}
              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                <select
                  data-testid="sub-editor-typing-select"
                  aria-label="سبک تایپ زیرنویس"
                  value={activeCue.animIn || "word_by_word"}
                  onChange={(e) =>
                    onUpdateText(activeCue.id, { animIn: e.target.value as OverlayAnimationId })
                  }
                  className="h-6 px-1.5 rounded bg-[#1B1411] border border-white/15 text-amber-100"
                >
                  {TYPING_STYLES.map((ts) => (
                    <option key={ts.id} value={ts.id}>
                      تایپ: {ts.label}
                    </option>
                  ))}
                </select>

                <select
                  data-testid="sub-editor-style-select"
                  aria-label="ظاهر زیرنویس"
                  value={activeCue.style}
                  onChange={(e) =>
                    onUpdateText(activeCue.id, { style: e.target.value as TextStyleId })
                  }
                  className="h-6 px-1.5 rounded bg-[#1B1411] border border-white/15 text-amber-100"
                >
                  {VISUAL_STYLES.map((vs) => (
                    <option key={vs.id} value={vs.id}>
                      {vs.label}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="فونت فارسی زیرنویس"
                  value={activeCue.fontFamily || faFonts[0]?.cssFamily}
                  onChange={(e) => onUpdateText(activeCue.id, { fontFamily: e.target.value })}
                  className="h-6 px-1.5 rounded bg-[#1B1411] border border-white/15 text-amber-100 max-w-[110px]"
                >
                  {faFonts.map((f) => (
                    <option key={f.id} value={f.cssFamily}>
                      {f.label.replace(" (محلی TTF)", "").replace(" TTF", "")}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="موقعیت عمودی زیرنویس"
                  value={activeCue.y < 0.35 ? "top" : activeCue.y > 0.65 ? "bottom" : "center"}
                  onChange={(e) =>
                    onUpdateText(activeCue.id, {
                      y: e.target.value === "top" ? 0.16 : e.target.value === "center" ? 0.5 : 0.84,
                    })
                  }
                  className="h-6 px-1.5 rounded bg-[#1B1411] border border-white/15 text-amber-100"
                >
                  <option value="bottom">پایین</option>
                  <option value="center">وسط</option>
                  <option value="top">بالا</option>
                </select>

                <div className="inline-flex items-center gap-1">
                  {COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      aria-label={`رنگ ${hex}`}
                      onClick={() => onUpdateText(activeCue.id, { customColor: hex })}
                      className={`w-4 h-4 rounded-full border cursor-pointer ${
                        (activeCue.customColor || "#FFFFFF").toLowerCase() === hex.toLowerCase()
                          ? "border-amber-300 ring-1 ring-amber-300 scale-110"
                          : "border-white/25"
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                </div>

                {sorted.length > 1 && (
                  <button
                    type="button"
                    data-testid="sub-editor-apply-all-btn"
                    onClick={handleApplyStyleToAll}
                    className="mr-auto inline-flex items-center gap-1 h-6 px-2 rounded-md bg-emerald-500/16 hover:bg-emerald-500/26 border border-emerald-400/35 text-emerald-200 font-bold cursor-pointer whitespace-nowrap"
                  >
                    <Check className="w-3 h-3" />
                    {appliedAllFlash ? "روی همه اعمال شد" : "اعمال سبک به همه"}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
