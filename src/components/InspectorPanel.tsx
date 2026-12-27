import {
  CheckCircle2,
  Lock,
  LockOpen,
  RotateCcw,
  Trash2,
  Volume2,
  XCircle,
} from "lucide-react";
import {
  EFFECT_PRESETS,
  FILTER_PRESETS,
  MEME_PRESETS,
  SFX_PRESETS,
  TEXT_COLOR_SWATCHES,
  TEXT_STYLE_PRESETS,
  TRANSITION_PRESETS,
} from "../data/presets";
import type {
  EffectId,
  FilterId,
  MemeAnimation,
  MemeEvent,
  SelectionTarget,
  SfxEvent,
  SfxId,
  TextOverlay,
  TextStyleId,
  TransitionId,
  VideoSegment,
} from "../types/editor";
import { formatTimecode } from "../utils/time";
import { SpeedRampEditor } from "./SpeedRampEditor";

interface InspectorPanelProps {
  duration: number;
  selection: SelectionTarget;
  segments: VideoSegment[];
  sfxEvents: SfxEvent[];
  memeEvents: MemeEvent[];
  textOverlays: TextOverlay[];
  onUpdateSegment: (id: string, patch: Partial<VideoSegment>) => void;
  onKeepOnlySegment: (id: string) => void;
  onUpdateSfx: (id: string, patch: Partial<SfxEvent>) => void;
  onDeleteSfx: (id: string) => void;
  onPlaySfx: (id: SfxId, volume?: number) => void;
  onUpdateMeme: (id: string, patch: Partial<MemeEvent>) => void;
  onDeleteMeme: (id: string) => void;
  onUpdateText: (id: string, patch: Partial<TextOverlay>) => void;
  onDeleteText: (id: string) => void;
}

export function InspectorPanel({
  duration,
  selection,
  segments,
  sfxEvents,
  memeEvents,
  textOverlays,
  onUpdateSegment,
  onKeepOnlySegment,
  onUpdateSfx,
  onDeleteSfx,
  onPlaySfx,
  onUpdateMeme,
  onDeleteMeme,
  onUpdateText,
  onDeleteText,
}: InspectorPanelProps) {
  const seg =
    selection?.type === "segment"
      ? segments.find((s) => s.id === selection.id)
      : undefined;
  const sfx =
    selection?.type === "sfx"
      ? sfxEvents.find((s) => s.id === selection.id)
      : undefined;
  const meme =
    selection?.type === "meme"
      ? memeEvents.find((m) => m.id === selection.id)
      : undefined;
  const txt =
    selection?.type === "text"
      ? textOverlays.find((t) => t.id === selection.id)
      : undefined;

  return (
    <aside className="w-[260px] shrink-0 hidden xl:flex flex-col bg-[#11141B] border-r border-white/[0.07] min-h-0">
      <div className="h-11 px-4 flex items-center justify-between border-b border-white/[0.07] shrink-0">
        <h2 className="text-[13px] font-semibold text-slate-100">تنظیمات بخش انتخاب‌شده</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {!seg && !sfx && !meme && !txt && (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm font-medium text-slate-300">هنوز موردی انتخاب نشده</p>
            <p className="text-xs leading-6 text-slate-500">
              روی یکی از بخش‌های ویدیو، میم، متن یا افکت صوتی در تایم‌لاین کلیک کن تا تنظیمات دقیقش اینجا نمایش داده بشه.
            </p>
          </div>
        )}

        {seg && (
          <div className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>بازه زمانی</span>
                <span className="font-mono-num text-slate-200">
                  {formatTimecode(seg.start)} - {formatTimecode(seg.end)}
                </span>
              </div>
              <input
                type="text"
                value={seg.label}
                onChange={(e) => onUpdateSegment(seg.id, { label: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#171B24] border border-white/[0.08] rounded-lg text-slate-100 focus:outline-none focus:border-amber-500/70"
                placeholder="نام بخش"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSegment(seg.id, { keep: !seg.keep })}
                className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                  seg.keep
                    ? "bg-red-500/15 text-red-300 hover:bg-red-500/25 border border-red-500/30"
                    : "bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 border border-emerald-500/30"
                }`}
              >
                {seg.keep ? (
                  <>
                    <XCircle className="w-3.5 h-3.5" />
                    حذف این بخش
                  </>
                ) : (
                  <>
                    <RotateCcw className="w-3.5 h-3.5" />
                    بازگردانی
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onKeepOnlySegment(seg.id)}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 text-xs font-medium rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                فقط این بماند
              </button>
            </div>

            <button
              type="button"
              onClick={() => onUpdateSegment(seg.id, { protected: !seg.protected })}
              className={`w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                seg.protected
                  ? "bg-amber-500/18 border-amber-500/45 text-amber-200"
                  : "bg-[#171B24] border-white/[0.08] text-slate-300 hover:border-amber-500/35"
              }`}
            >
              {seg.protected ? (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  محافظت‌شده از حذف هوش مصنوعی
                </>
              ) : (
                <>
                  <LockOpen className="w-3.5 h-3.5" />
                  محافظت این بخش از حذف هوش مصنوعی
                </>
              )}
            </button>

            <div className="pt-3 border-t border-white/[0.07]">
              <SpeedRampEditor
                segment={seg}
                onUpdateSegment={onUpdateSegment}
                compact
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <label className="text-slate-300">میزان زوم ثابت</label>
                <span className="font-mono-num text-amber-400">{Math.round(seg.zoomLevel * 100)}%</span>
              </div>
              <input
                type="range"
                min={1}
                max={1.8}
                step={0.05}
                value={seg.zoomLevel}
                onChange={(e) =>
                  onUpdateSegment(seg.id, { zoomLevel: Number(e.target.value) })
                }
                className="w-full studio-slider"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-slate-300">فیلتر رنگ</label>
              <select
                value={seg.filter}
                onChange={(e) =>
                  onUpdateSegment(seg.id, { filter: e.target.value as FilterId })
                }
                className="w-full px-3 py-2 text-xs bg-[#171B24] border border-white/[0.08] rounded-lg text-slate-100 focus:outline-none focus:border-amber-500/70"
              >
                {FILTER_PRESETS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-slate-300">افکت حرکتی / تصویری</label>
              <select
                value={seg.effect}
                onChange={(e) =>
                  onUpdateSegment(seg.id, { effect: e.target.value as EffectId })
                }
                className="w-full px-3 py-2 text-xs bg-[#171B24] border border-white/[0.08] rounded-lg text-slate-100 focus:outline-none focus:border-amber-500/70"
              >
                {EFFECT_PRESETS.map((ef) => (
                  <option key={ef.id} value={ef.id}>
                    {ef.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-slate-300">ترنزیشن ورود</label>
              <select
                value={seg.transition}
                onChange={(e) =>
                  onUpdateSegment(seg.id, {
                    transition: e.target.value as TransitionId,
                  })
                }
                className="w-full px-3 py-2 text-xs bg-[#171B24] border border-white/[0.08] rounded-lg text-slate-100 focus:outline-none focus:border-amber-500/70"
              >
                {TRANSITION_PRESETS.map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {sfx && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-amber-400">افکت صوتی</span>
              <button
                type="button"
                onClick={() => onDeleteSfx(sfx.id)}
                className="p-1.5 text-red-400 hover:bg-red-500/15 rounded-md cursor-pointer"
                title="حذف افکت صوتی"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-slate-300">نوع صدا</label>
              <select
                value={sfx.sfxId}
                onChange={(e) => {
                  const nextId = e.target.value as SfxId;
                  const preset = SFX_PRESETS.find((p) => p.id === nextId);
                  onUpdateSfx(sfx.id, {
                    sfxId: nextId,
                    label: preset?.name || nextId,
                  });
                }}
                className="w-full px-3 py-2 text-xs bg-[#171B24] border border-white/[0.08] rounded-lg text-slate-100"
              >
                {SFX_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label className="text-slate-300">زمان اجرا</label>
                <span className="font-mono-num text-slate-200">{formatTimecode(sfx.time)}</span>
              </div>
              <input
                type="range"
                min={0}
                max={Math.max(0.5, duration - 0.1)}
                step={0.1}
                value={sfx.time}
                onChange={(e) => onUpdateSfx(sfx.id, { time: Number(e.target.value) })}
                className="w-full studio-slider"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label className="text-slate-300">بلندی صدا</label>
                <span className="font-mono-num text-amber-400">{Math.round(sfx.volume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={sfx.volume}
                onChange={(e) => onUpdateSfx(sfx.id, { volume: Number(e.target.value) })}
                className="w-full studio-slider"
              />
            </div>

            <button
              type="button"
              onClick={() => onPlaySfx(sfx.sfxId, sfx.volume)}
              className="w-full inline-flex items-center justify-center gap-2 py-2 text-xs font-medium bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 border border-amber-500/30 rounded-lg cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              پخش آزمایشی صدا
            </button>
          </div>
        )}

        {meme && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-violet-300">
                {MEME_PRESETS.find((m) => m.id === meme.memeId)?.name || "میم سفارشی"}
              </span>
              <button
                type="button"
                onClick={() => onDeleteMeme(meme.id)}
                className="p-1.5 text-red-400 hover:bg-red-500/15 rounded-md cursor-pointer"
                title="حذف میم"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-slate-300">کپشن روی میم</label>
              <input
                type="text"
                value={meme.caption}
                onChange={(e) => onUpdateMeme(meme.id, { caption: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#171B24] border border-white/[0.08] rounded-lg text-slate-100"
                placeholder="مثلاً: پشمام!"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-slate-300">انیمیشن ورود</label>
              <select
                value={meme.animation}
                onChange={(e) =>
                  onUpdateMeme(meme.id, { animation: e.target.value as MemeAnimation })
                }
                className="w-full px-3 py-2 text-xs bg-[#171B24] border border-white/[0.08] rounded-lg text-slate-100"
              >
                <option value="none">بدون انیمیشن</option>
                <option value="pop">پاپ ناگهانی</option>
                <option value="bounce">پرش فنری</option>
                <option value="shake">لرزش طنز</option>
                <option value="spin">چرخش (Spin)</option>
                <option value="scale_zoom">اسکیل و زوم</option>
                <option value="slide_up">ورود از پایین</option>
                <option value="slide_left">ورود از کنار</option>
                <option value="slide">اسلاید</option>
                <option value="fade">محو نرم</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-[11px] text-slate-400">شروع (ث)</label>
                <input
                  type="number"
                  min={0}
                  max={Math.max(0, meme.end - 0.3)}
                  step={0.1}
                  value={meme.start}
                  onChange={(e) =>
                    onUpdateMeme(meme.id, {
                      start: Math.max(0, Math.min(meme.end - 0.3, Number(e.target.value))),
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono-num bg-[#171B24] border border-white/[0.08] rounded-lg text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] text-slate-400">پایان (ث)</label>
                <input
                  type="number"
                  min={meme.start + 0.3}
                  max={duration}
                  step={0.1}
                  value={meme.end}
                  onChange={(e) =>
                    onUpdateMeme(meme.id, {
                      end: Math.max(meme.start + 0.3, Math.min(duration, Number(e.target.value))),
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono-num bg-[#171B24] border border-white/[0.08] rounded-lg text-slate-100"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label className="text-slate-300">اندازه</label>
                <span className="font-mono-num text-amber-400">{Math.round(meme.scale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.6}
                step={0.05}
                value={meme.scale}
                onChange={(e) => onUpdateMeme(meme.id, { scale: Number(e.target.value) })}
                className="w-full studio-slider"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label className="text-slate-300">موقعیت افقی</label>
                <span className="font-mono-num text-slate-300">{Math.round(meme.x * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.12}
                max={0.88}
                step={0.02}
                value={meme.x}
                onChange={(e) => onUpdateMeme(meme.id, { x: Number(e.target.value) })}
                className="w-full studio-slider"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label className="text-slate-300">موقعیت عمودی</label>
                <span className="font-mono-num text-slate-300">{Math.round(meme.y * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.14}
                max={0.86}
                step={0.02}
                value={meme.y}
                onChange={(e) => onUpdateMeme(meme.id, { y: Number(e.target.value) })}
                className="w-full studio-slider"
              />
            </div>
          </div>
        )}

        {txt && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-sky-300">متن / زیرنویس</span>
              <button
                type="button"
                onClick={() => onDeleteText(txt.id)}
                className="p-1.5 text-red-400 hover:bg-red-500/15 rounded-md cursor-pointer"
                title="حذف متن"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-slate-300">متن نمایشی</label>
              <textarea
                rows={2}
                value={txt.text}
                onChange={(e) => onUpdateText(txt.id, { text: e.target.value })}
                className="w-full px-3 py-2 text-xs bg-[#171B24] border border-white/[0.08] rounded-lg text-slate-100 resize-none focus:outline-none focus:border-amber-500/70"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs text-slate-300">استایل</label>
              <div className="grid grid-cols-2 gap-1.5">
                {TEXT_STYLE_PRESETS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      onUpdateText(txt.id, { style: s.id as TextStyleId })
                    }
                    className={`p-1.5 rounded-lg border text-center cursor-pointer transition-colors ${
                      txt.style === s.id
                        ? "bg-amber-500/15 border-amber-500/70"
                        : "bg-[#171B24] border-white/[0.08] hover:border-white/25"
                    }`}
                  >
                    <span className={`text-[10px] truncate block ${s.previewClass}`}>
                      {s.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="text-slate-300">رنگ متن</label>
                <button
                  type="button"
                  onClick={() => onUpdateText(txt.id, { customColor: undefined })}
                  className="text-[10px] text-slate-400 hover:text-amber-300 cursor-pointer"
                >
                  پیش‌فرض
                </button>
              </div>
              <div className="flex items-center justify-between gap-1">
                {TEXT_COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    title={sw.label}
                    onClick={() => onUpdateText(txt.id, { customColor: sw.hex })}
                    style={{ backgroundColor: sw.hex }}
                    className={`w-5 h-5 rounded-full cursor-pointer ${
                      txt.customColor === sw.hex
                        ? "ring-2 ring-white ring-offset-2 ring-offset-[#11141B]"
                        : "opacity-85 hover:opacity-100"
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="block text-[11px] text-slate-400">شروع (ث)</label>
                <input
                  type="number"
                  min={0}
                  max={Math.max(0, txt.end - 0.3)}
                  step={0.1}
                  value={txt.start}
                  onChange={(e) =>
                    onUpdateText(txt.id, {
                      start: Math.max(0, Math.min(txt.end - 0.3, Number(e.target.value))),
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono-num bg-[#171B24] border border-white/[0.08] rounded-lg text-slate-100"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] text-slate-400">پایان (ث)</label>
                <input
                  type="number"
                  min={txt.start + 0.3}
                  max={duration}
                  step={0.1}
                  value={txt.end}
                  onChange={(e) =>
                    onUpdateText(txt.id, {
                      end: Math.max(txt.start + 0.3, Math.min(duration, Number(e.target.value))),
                    })
                  }
                  className="w-full px-2 py-1.5 text-xs font-mono-num bg-[#171B24] border border-white/[0.08] rounded-lg text-slate-100"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label className="text-slate-300">اندازه فونت</label>
                <span className="font-mono-num text-amber-400">{Math.round(txt.scale * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.65}
                max={1.6}
                step={0.05}
                value={txt.scale}
                onChange={(e) => onUpdateText(txt.id, { scale: Number(e.target.value) })}
                className="w-full studio-slider"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label className="text-slate-300">موقعیت عمودی</label>
                <span className="font-mono-num text-slate-300">{Math.round(txt.y * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.1}
                max={0.92}
                step={0.02}
                value={txt.y}
                onChange={(e) => onUpdateText(txt.id, { y: Number(e.target.value) })}
                className="w-full studio-slider"
              />
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
