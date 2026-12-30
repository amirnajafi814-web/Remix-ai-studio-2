// On-device, zero-cost, unlimited Persian editing assistant engine.
// Runs locally in the browser with ZERO internet calls and ZERO API quotas.
// Used seamlessly whenever the device is offline, a cloud request times out,
// or Gemini rate limits/keys block cloud requests.

import type {
  AiDirectorPlan,
  AiEditVariant,
  AnimatedOverlayClip,
  AspectRatio,
  ChannelModeId,
  EffectId,
  FilterId,
  FxLayerClip,
  MemeEvent,
  SfxEvent,
  ShortsCandidate,
  TextOverlay,
  TextStyleId,
  TransitionClip,
  TransitionId,
  VideoSegment,
} from "../types/editor";
import type {
  MotionGraphicsPlan,
  MotionGraphicsStyleId,
} from "./motionGraphicsPlanner.ts";
import { DEFAULT_TRACK_IDS } from "./multitrackOps.ts";

export interface OfflineCoachSuggestion {
  id: string;
  title: string;
  reason: string;
  prompt: string;
}

export function isOfflineOrQuotaError(err: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return true;
  }
  const msg = err instanceof Error ? err.message : String(err ?? "");
  return /Failed to fetch|NetworkError|Load failed|ارتباط با سرور|قطع شد|timeout|timed out|زمان پاسخ|سهمیه|RESOURCE_EXHAUSTED|quota|429|API_KEY|کلید API|دسترسی به API|503|شلوغ است|502|504/i.test(
    msg
  );
}

function uid(prefix: string, idx: number): string {
  return `${prefix}-${Date.now()}-${idx}`;
}

function round2(n: number): number {
  return Number(n.toFixed(2));
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

export function parseOfflineCommandIntent(prompt: string): {
  speed?: number;
  filter?: FilterId;
  effect?: EffectId;
  transition?: TransitionId;
  wantZoom: boolean;
  wantSubtitles: boolean;
  wantMeme: boolean;
  wantSfx: boolean;
  wantTrimShort: boolean;
  wantRemoveIntroOutro: boolean;
  wantCalm: boolean;
  wantEnergetic: boolean;
  quotedText: string | null;
} {
  const p = prompt.trim().toLowerCase();

  let speed: number | undefined;
  const speedMatch = p.match(/(\d+(?:[.,]\d+)?)\s*x|سرعت\s*(\d+(?:[.,]\d+)?)/);
  if (speedMatch) {
    const val = Number((speedMatch[1] || speedMatch[2] || "").replace(",", "."));
    if (Number.isFinite(val) && val >= 0.3 && val <= 3) speed = round2(val);
  } else if (/اسلوموشن|آهسته|کندتر/.test(p)) {
    speed = 0.6;
  } else if (/خیلی تند|سریع‌تر|سریعتر|تند کن|فست/.test(p)) {
    speed = 1.35;
  }

  let filter: FilterId | undefined;
  if (/سیاه\s*و?\s*سفید|نوار|نوستالژی.*تیره|noir/.test(p)) filter = "noir";
  else if (/سینمایی|فیلمی|cinematic/.test(p)) filter = "cinematic";
  else if (/گرم|آفتابی|طلایی|warm/.test(p)) filter = "warm";
  else if (/سرد|آبی|cool/.test(p)) filter = "cool";
  else if (/قدیمی|وینتیج|نوستالژی|vintage/.test(p)) filter = "vintage";
  else if (/رویایی|نرم|dreamy/.test(p)) filter = "dreamy";
  else if (/شاد|پررنگ|زنده|vibrant/.test(p)) filter = "vibrant";
  else if (/کنتراست|تیز|contrast/.test(p)) filter = "contrast";

  let effect: EffectId | undefined;
  if (/گلیچ|glitch/.test(p)) effect = "glitch";
  else if (/لرزش|شیک|shake/.test(p)) effect = "shake";
  else if (/فلش|flash/.test(p)) effect = "flash";
  else if (/پانچ|ضربه/.test(p)) effect = "punch_in";
  else if (/زوم\s*آوت|عقب/.test(p)) effect = "zoom_out";
  else if (/زوم|zoom|نزدیک/.test(p)) effect = "cinematic_zoom";
  else if (/نور|light/.test(p)) effect = "light_leaks";
  else if (/وینیت|حاشیه/.test(p)) effect = "vignette";

  let transition: TransitionId | undefined;
  if (/محو|فید|نرم|fade/.test(p)) transition = "fade";
  else if (/بوکه|bokeh/.test(p)) transition = "bokeh_fade";
  else if (/فلش.*ترنز|فلاش/.test(p)) transition = "flash_cut";
  else if (/زوم\s*پانچ|کوبنده/.test(p)) transition = "zoom_punch";
  else if (/گلیچ/.test(p)) transition = "glitch";
  else if (/کات|سریع/.test(p)) transition = "cut";
  else if (/ترنزیشن|جابه/.test(p)) transition = "smooth_warp";

  const quotedMatch = prompt.match(/[«"]([^»"]{2,50})[»"]/);
  const quotedText = quotedMatch ? quotedMatch[1].trim() : null;

  return {
    speed,
    filter,
    effect,
    transition,
    wantZoom: /زوم|zoom|پانچ|نزدیک/.test(p),
    wantSubtitles: /زیرنویس|تیتر|متن|نوشته|کپشن/.test(p) || Boolean(quotedText),
    wantMeme: /میم|فان|خنده|طنز|شوخی/.test(p),
    wantSfx: /افکت\s*صدا|صدا|ووش|بوم|sfx|موزیک|هیجان/.test(p),
    wantTrimShort: /کوتاه|خلاصه|شورت|ریلز|برش|پاک|حذف/.test(p),
    wantRemoveIntroOutro: /اول.*حذف|آخر.*حذف|سکوت|اضافی/.test(p),
    wantCalm: /آرام|ساده|تمیز|مینیمال|طبیعت|ولاگ/.test(p),
    wantEnergetic: /پرانرژی|هیجانی|وایرال|خفن|حرفه‌ای|حرفه ای|تند/.test(p),
    quotedText,
  };
}

export function runOfflineAiEdit(params: {
  prompt: string;
  duration: number;
  channelMode: ChannelModeId;
  segments: VideoSegment[];
  existingSfx?: SfxEvent[];
  existingMemes?: MemeEvent[];
  existingTexts?: TextOverlay[];
  isQuotaFallback?: boolean;
}): {
  summary: string;
  segments: VideoSegment[];
  sfxEvents: SfxEvent[];
  memeEvents: MemeEvent[];
  textOverlays: TextOverlay[];
} {
  const safeDur = Math.max(5, params.duration || 60);
  const intent = parseOfflineCommandIntent(params.prompt);
  const isQuiet =
    intent.wantCalm || params.channelMode === "general" || params.channelMode === "vlog";

  let baseSegments = params.segments.length
    ? params.segments.map((s) => ({ ...s }))
    : [
        {
          id: uid("off-seg", 0),
          start: 0,
          end: safeDur,
          keep: true,
          label: "بخش اصلی",
          category: "intro" as const,
          speed: 1,
          filter: "none" as const,
          effect: "none" as const,
          transition: "cut" as const,
          zoomLevel: 1,
          order: 0,
          protected: false,
        },
      ];

  // If user asked to shorten a single long segment, split it cleanly into 3 acts
  if (intent.wantTrimShort && baseSegments.length === 1 && safeDur >= 15) {
    const s = baseSegments[0];
    const d = s.end - s.start;
    baseSegments = [
      { ...s, id: uid("off-seg", 0), end: round2(s.start + d * 0.35), label: "شروع سریع", order: 0 },
      { ...s, id: uid("off-seg", 1), start: round2(s.start + d * 0.35), end: round2(s.start + d * 0.72), label: "لحظه اصلی", category: "climax", order: 1 },
      { ...s, id: uid("off-seg", 2), start: round2(s.start + d * 0.72), label: "جمع‌بندی", category: "other", order: 2 },
    ];
  }

  const actions: string[] = [];
  const nextSegments = baseSegments.map((seg, idx) => {
    if (seg.protected) return seg;
    const next: VideoSegment = { ...seg };
    if (intent.speed !== undefined) {
      next.speed = intent.speed;
    } else if (intent.wantEnergetic && !intent.wantCalm) {
      next.speed = 1.12;
    }
    if (intent.filter) {
      next.filter = intent.filter;
    } else if (intent.wantCalm && next.filter === "none") {
      next.filter = "warm";
    } else if (intent.wantEnergetic && next.filter === "none") {
      next.filter = "vibrant";
    }
    if (intent.effect) {
      next.effect = intent.effect;
      if (intent.wantZoom) next.zoomLevel = Math.max(1.12, next.zoomLevel || 1);
    } else if (intent.wantZoom && idx % 2 === 0) {
      next.effect = "punch_in";
      next.zoomLevel = 1.14;
    } else if (intent.wantEnergetic && idx === 0) {
      next.effect = "cinematic_zoom";
      next.zoomLevel = 1.1;
    }
    if (intent.transition) {
      next.transition = intent.transition;
    } else if (idx > 0) {
      next.transition = intent.wantCalm ? "fade" : intent.wantEnergetic ? "zoom_punch" : "bokeh_fade";
    }
    if (intent.wantRemoveIntroOutro && baseSegments.length >= 3 && idx === baseSegments.length - 1) {
      next.keep = false;
    }
    return next;
  });

  if (intent.speed !== undefined) actions.push(`سرعت روی ${intent.speed}x تنظیم شد`);
  if (intent.filter) actions.push(`فیلتر رنگ «${intent.filter}» اعمال شد`);
  else if (intent.wantCalm) actions.push("رنگ گرم و آرام اعمال شد");
  else if (intent.wantEnergetic) actions.push("رنگ زنده و ریتم سریع اعمال شد");
  if (intent.wantZoom || intent.effect) actions.push("زوم و افکت حرکتی روی پلان‌ها قرار گرفت");
  if (intent.transition) actions.push(`ترنزیشن «${intent.transition}» تنظیم شد`);
  if (intent.wantRemoveIntroOutro && baseSegments.length >= 3) {
    actions.push("پانل انتهایی برای شروع تمیزتر مخفی شد (قابل بازگردانی)");
  }

  const sfxEvents: SfxEvent[] = [...(params.existingSfx || [])];
  if (intent.wantSfx || (intent.wantEnergetic && !isQuiet)) {
    nextSegments.forEach((seg, idx) => {
      if (idx > 0 && sfxEvents.length < 8) {
        sfxEvents.push({
          id: uid("off-sfx", idx),
          time: round2(clamp(seg.start, 0, safeDur - 0.1)),
          sfxId: idx % 2 === 0 ? "pop" : "whoosh",
          volume: isQuiet ? 0.45 : 0.68,
          label: idx % 2 === 0 ? "پاپ نرم" : "ووش ترنزیشن",
          trackId: DEFAULT_TRACK_IDS.sfx,
        });
      }
    });
    actions.push("افکت صوتی هماهنگ با برش‌ها اضافه شد");
  }

  const memeEvents: MemeEvent[] = [...(params.existingMemes || [])];
  if (intent.wantMeme) {
    const mid = nextSegments[Math.min(1, nextSegments.length - 1)];
    const start = round2(clamp(mid.start + 1, 0, Math.max(0, safeDur - 2.5)));
    memeEvents.push({
      id: uid("off-meme", 0),
      start,
      end: round2(Math.min(safeDur, start + 2.5)),
      memeId: "cool_dog",
      caption: "عالی!",
      x: 0.78,
      y: 0.25,
      scale: 0.9,
      animation: "pop",
      trackId: DEFAULT_TRACK_IDS.image,
    });
    actions.push("یک میم واکنش روی لحظه کلیدی قرار گرفت");
  }

  const textOverlays: TextOverlay[] = [...(params.existingTexts || [])];
  if (intent.wantSubtitles) {
    const first = nextSegments.find((s) => s.keep) || nextSegments[0];
    const start = round2(clamp(first.start + 0.3, 0, Math.max(0, safeDur - 2)));
    textOverlays.push({
      id: uid("off-txt", 0),
      start,
      end: round2(Math.min(safeDur, start + Math.min(3.5, first.end - first.start))),
      text: intent.quotedText || (isQuiet ? "شروع یک لحظه زیبا" : "این لحظه رو ببین!"),
      style: isQuiet ? "subtitle" : "bold_pop",
      x: 0.5,
      y: isQuiet ? 0.82 : 0.22,
      scale: 1,
      animIn: isQuiet ? "fade" : "elastic_pop",
      animOut: "fade",
      trackId: DEFAULT_TRACK_IDS.text,
    });
    actions.push("متن/تیتر فارسی قابل ویرایش اضافه شد");
  }

  const prefix = params.isQuotaFallback
    ? "سهمیه سرویس ابری موقتاً پر بود — با موتور هوشمند محلی (رایگان و نامحدود) انجام شد: "
    : "در حالت آفلاین با موتور هوشمند محلی (رایگان و نامحدود) انجام شد: ";

  return {
    summary:
      actions.length > 0
        ? `${prefix}${actions.join(" · ")}.`
        : `${prefix}تنظیمات نور، ریتم و ترنزیشن نرم روی کل تایم‌لاین اعمال شد.`,
    segments: nextSegments,
    sfxEvents,
    memeEvents,
    textOverlays,
  };
}

export function buildOfflineAiDirectorPlan(params: {
  prompt: string;
  duration: number;
  channelMode: ChannelModeId;
  segments: VideoSegment[];
}): AiDirectorPlan {
  const safeDur = Math.max(5, params.duration || 60);
  const base = params.segments.length
    ? params.segments
    : [
        {
          id: uid("dir-base", 0),
          start: 0,
          end: safeDur,
          keep: true,
          label: "بخش اصلی",
          category: "intro" as const,
          speed: 1,
          filter: "none" as const,
          effect: "none" as const,
          transition: "cut" as const,
          zoomLevel: 1,
          order: 0,
          protected: false,
        },
      ];

  const makeVariant = (
    id: string,
    title: string,
    styleTag: string,
    description: string,
    reasoning: string,
    musicMood: string,
    filter: FilterId,
    effect: EffectId,
    transition: TransitionId,
    speed: number,
    caption: string,
    textStyle: TextStyleId,
    addSfx: boolean
  ): AiEditVariant => {
    const segs: VideoSegment[] = base.map((s, idx) =>
      s.protected
        ? { ...s }
        : {
            ...s,
            filter,
            effect: idx % 2 === 0 ? effect : "none",
            transition: idx === 0 ? "cut" : transition,
            speed,
            zoomLevel: effect === "punch_in" ? 1.14 : effect === "cinematic_zoom" ? 1.08 : 1,
          }
    );
    const sfxEvents: SfxEvent[] = addSfx
      ? segs.slice(1, 5).map((s, i) => ({
          id: uid(`dir-sfx-${id}`, i),
          time: round2(clamp(s.start, 0, safeDur - 0.1)),
          sfxId: i % 2 === 0 ? "whoosh" : "pop",
          volume: 0.55,
          label: i % 2 === 0 ? "ووش" : "پاپ",
          trackId: DEFAULT_TRACK_IDS.sfx,
        }))
      : [];
    const textOverlays: TextOverlay[] = [
      {
        id: uid(`dir-txt-${id}`, 0),
        start: 0.4,
        end: round2(Math.min(safeDur, 3.6)),
        text: caption,
        style: textStyle,
        x: 0.5,
        y: textStyle === "subtitle" ? 0.82 : 0.24,
        scale: 1,
        animIn: textStyle === "subtitle" ? "fade" : "elastic_pop",
        animOut: "fade",
        trackId: DEFAULT_TRACK_IDS.text,
      },
    ];
    return {
      id,
      title,
      description,
      styleTag,
      musicMood,
      reasoning,
      segments: segs,
      sfxEvents,
      memeEvents: [],
      textOverlays,
    };
  };

  return {
    prompt: params.prompt,
    summary:
      "۳ نسخه پیشنهادی با موتور هوشمند محلی (آفلاین · رایگان و نامحدود) آماده شد؛ هر کدام را که دوست داری انتخاب کن.",
    conflicts: [],
    createdAt: Date.now(),
    variants: [
      makeVariant(
        "offline_clean",
        "نسخه ۱: آرام و سینمایی",
        "سینمایی",
        "رنگ گرم طبیعی، زوم ملایم و ترنزیشن محو تمیز — مناسب ویدیوی روزمره و طبیعت.",
        "حفظ حس واقعی تصویر بدون شلوغی اضافی.",
        "آرام و دلنشین",
        "warm",
        "cinematic_zoom",
        "fade",
        1,
        "یک لحظه آرام و ماندگار",
        "subtitle",
        false
      ),
      makeVariant(
        "offline_energetic",
        "نسخه ۲: پرانرژی و ریتم‌دار",
        "پرانرژی",
        "رنگ زنده، زوم ضربه‌ای، سرعت کمی بالاتر و افکت صوتی هماهنگ.",
        "افزایش جذابیت در ثانیه‌های اول و جلوگیری از افت ریتم.",
        "شاد و پرتحرک",
        "vibrant",
        "punch_in",
        "zoom_punch",
        1.1,
        "اینجا رو از دست نده!",
        "bold_pop",
        true
      ),
      makeVariant(
        "offline_short",
        "نسخه ۳: آماده ریلز و شورتز",
        "شورتز",
        "کنتراست شفاف، برش سریع، تیتر درشت خوانا و ریتم فشرده موبایل.",
        "بهینه برای دیده‌شدن سریع روی صفحه گوشی.",
        "مدرن و سریع",
        "contrast",
        "zoom_in",
        "flash_cut",
        1.18,
        "نکته مهم ویدیو!",
        "neon_glow",
        true
      ),
    ],
  };
}

export function buildOfflineShortsCandidates(params: {
  duration: number;
  count: number;
  minDur: number;
  maxDur: number;
  segments: VideoSegment[];
}): ShortsCandidate[] {
  const safeDur = Math.max(5, params.duration || 60);
  const targetCount = clamp(Math.round(params.count || 3), 1, 4);
  const kept = params.segments.filter((s) => s.keep);
  const pool = kept.length > 0 ? kept : params.segments;
  const clipLen = clamp(Math.min(params.maxDur || 25, Math.max(params.minDur || 8, safeDur / targetCount)), 4, safeDur);

  const labels = [
    { title: "شروع سریع و جذاب", hook: "این لحظه رو حتماً تا آخر ببین!", style: "exciting" as const },
    { title: "بخش اوج ویدیو", hook: "بهترین بخش ویدیو دقیقاً اینجاست", style: "fast_viral" as const },
    { title: "جمع‌بندی کوتاه و تمیز", hook: "خلاصه کل ماجرا در چند ثانیه", style: "dialogue" as const },
    { title: "نگاه نزدیک به لحظه خاص", hook: "این جزئیات رو نباید از دست داد", style: "reaction" as const },
  ];

  return Array.from({ length: targetCount }).map((_, idx) => {
    const seg = pool[idx % Math.max(1, pool.length)];
    const start = seg
      ? round2(clamp(seg.start, 0, Math.max(0, safeDur - 4)))
      : round2(clamp((idx * safeDur) / targetCount, 0, Math.max(0, safeDur - 4)));
    const end = round2(clamp(start + clipLen, start + Math.min(4, safeDur), safeDur));
    const meta = labels[idx % labels.length];
    return {
      id: uid("off-short", idx),
      title: seg?.label ? `${meta.title} — ${seg.label}` : meta.title,
      hookLine: meta.hook,
      style: meta.style,
      reason: "پیشنهاد هوشمند آفلاین بر اساس چیدمان و طول پلان‌های تایم‌لاین",
      start,
      end,
      targetDuration: round2(end - start),
      cropFocusX: 0.5,
      cropFocusY: 0.45,
      musicMood: "مناسب ریلز و شورتز",
      estimatedScore: clamp(82 - idx * 4, 65, 90),
      status: "pending" as const,
      cuts: [
        {
          start,
          end,
          label: meta.title,
          speed: 1.05,
          effect: idx % 2 === 0 ? "cinematic_zoom" : "punch_in",
          zoomLevel: 1.12,
          freezeFrame: false,
          cameraMode: "gameplay_full",
        },
      ],
      captions: [
        {
          timeOffset: 0.2,
          duration: round2(Math.min(3, Math.max(1, end - start - 0.3))),
          text: meta.hook,
        },
      ],
      memes: [],
      sfx: [
        {
          timeOffset: 0.1,
          sfxId: "whoosh",
          label: "ووش ورود",
        },
      ],
    };
  });
}

export function buildOfflineMotionGraphicsPlan(params: {
  duration: number;
  styleId: MotionGraphicsStyleId;
  intensity: number;
  includeAtmosphere: boolean;
  includeTransitions: boolean;
  includeSfx: boolean;
  segments: VideoSegment[];
}): MotionGraphicsPlan {
  const safeDur = Math.max(3, params.duration || 60);
  const segs = params.segments.filter((s) => s.keep);
  const active = segs.length > 0 ? segs : [{ start: 0, end: safeDur, label: "لحظه اصلی" }];
  const intensity = clamp(params.intensity || 0.9, 0.3, 1.5);

  const isCalm = params.styleId === "cinematic_minimal";
  const isNews = params.styleId === "news_lower_third";
  const isNeon = params.styleId === "neon_pop" || params.styleId === "gaming_pulse";

  const textStyle: TextStyleId = isCalm
    ? "subtitle"
    : isNews
    ? "glass_card"
    : isNeon
    ? "neon_glow"
    : "bold_pop";

  const textOverlays: TextOverlay[] = active.slice(0, 3).map((seg, idx) => {
    const start = round2(clamp(seg.start + 0.3, 0, Math.max(0, safeDur - 1.5)));
    const end = round2(Math.min(safeDur, start + Math.min(3.2, Math.max(1.5, seg.end - seg.start - 0.2))));
    return {
      id: uid("off-mg-txt", idx),
      start,
      end,
      text: seg.label && seg.label.trim().length >= 2 ? seg.label.trim().slice(0, 28) : idx === 0 ? "شروع داستان" : "ادامه ماجرا",
      style: textStyle,
      x: 0.5,
      y: isCalm || isNews ? 0.8 : 0.22,
      scale: isCalm ? 0.95 : 1.08,
      animIn: isCalm ? "fade" : isNews ? "typewriter" : "elastic_pop",
      animOut: "fade",
      fontFamily: isCalm ? "Vazirmatn" : "Lalezar",
      trackId: DEFAULT_TRACK_IDS.text,
    };
  });

  const fxClips: FxLayerClip[] = active.slice(0, 2).map((seg, idx) => ({
    id: uid("off-mg-fx", idx),
    trackId: DEFAULT_TRACK_IDS.fx,
    effect: isCalm ? "cinematic_zoom" : isNeon ? "rgb_split" : "punch_in",
    filter: isCalm ? "warm" : isNeon ? "vibrant" : "cinematic",
    label: isCalm ? "زوم سینمایی" : isNeon ? "درخشش مدرن" : "زوم ضربه‌ای",
    start: round2(clamp(seg.start, 0, Math.max(0, safeDur - 1.2))),
    end: round2(Math.min(safeDur, seg.start + Math.min(2.6, Math.max(1.2, seg.end - seg.start)))),
    intensity: round2(clamp(intensity * 0.85, 0.3, 1.3)),
  }));

  const transitionClips: TransitionClip[] = params.includeTransitions
    ? active.slice(1, 4).map((seg, idx) => ({
        id: uid("off-mg-tr", idx),
        trackId: DEFAULT_TRACK_IDS.transition,
        transition: isCalm ? "bokeh_fade" : isNeon ? "neon_sweep" : "zoom_punch",
        label: isCalm ? "محو بوکه" : isNeon ? "نئون" : "زوم پانچ",
        start: round2(clamp(seg.start - 0.3, 0, Math.max(0, safeDur - 0.7))),
        end: round2(Math.min(safeDur, seg.start + 0.35)),
      }))
    : [];

  const animatedOverlays: AnimatedOverlayClip[] = params.includeAtmosphere
    ? [
        {
          id: uid("off-mg-ov", 0),
          trackId: DEFAULT_TRACK_IDS.overlay,
          kind: isCalm ? "light_leak" : isNeon ? "fireworks_spark" : "speed_lines",
          label: isCalm ? "نور گرم نرم" : isNeon ? "درخشش جوی" : "خطوط حرکت",
          start: 0,
          end: round2(Math.min(safeDur, 4)),
          opacity: isCalm ? 0.42 : 0.58,
          intensity: round2(intensity * 0.8),
          speed: 1,
        },
      ]
    : [];

  const sfxEvents: SfxEvent[] = params.includeSfx
    ? active.slice(0, 3).map((seg, idx) => ({
        id: uid("off-mg-sfx", idx),
        time: round2(clamp(seg.start + 0.1, 0, Math.max(0, safeDur - 0.1))),
        sfxId: idx === 0 ? "whoosh" : "pop",
        volume: isCalm ? 0.4 : 0.65,
        label: idx === 0 ? "ووش ورود" : "پاپ",
        trackId: DEFAULT_TRACK_IDS.sfx,
      }))
    : [];

  return {
    summary:
      "موشن‌گرافیک آفلاین (رایگان و نامحدود) بر اساس پلان‌های تایم‌لاین ساخته شد؛ آماده پیش‌نمایش و اعمال روی پروژه.",
    styleUsed: params.styleId,
    textOverlays,
    fxClips,
    transitionClips,
    animatedOverlays,
    sfxEvents,
  };
}

export function buildOfflineSubtitles(params: {
  duration: number;
  style: TextStyleId;
  topicHint?: string;
  segments: VideoSegment[];
}): TextOverlay[] {
  const safeDur = Math.max(3, params.duration || 30);
  const kept = params.segments.filter((s) => s.keep);
  const source = kept.length > 0 ? kept : [{ start: 0, end: safeDur, label: params.topicHint || "زیرنویس اول" }];

  return source.slice(0, 10).map((seg, idx) => {
    const start = round2(clamp(seg.start + 0.2, 0, Math.max(0, safeDur - 1)));
    const end = round2(Math.min(safeDur, Math.max(start + 1.5, Math.min(seg.end - 0.1, start + 4))));
    const baseText =
      seg.label && seg.label.trim().length > 1
        ? seg.label.trim()
        : params.topicHint?.trim()
        ? `${params.topicHint.trim()} — بخش ${idx + 1}`
        : `متن زیرنویس ${idx + 1}`;
    return {
      id: uid("off-sub", idx),
      start,
      end,
      text: baseText,
      style: params.style,
      x: 0.5,
      y: 0.84,
      scale: 1,
      animIn: "fade",
      animOut: "fade",
      trackId: DEFAULT_TRACK_IDS.text,
    };
  });
}

export function buildOfflineCoachSuggestions(params: {
  aspectRatio: AspectRatio;
  segmentCount: number;
  textCount: number;
  sfxCount: number;
  fxCount: number;
}): { greeting: string; suggestions: OfflineCoachSuggestion[] } {
  const suggestions: OfflineCoachSuggestion[] = [];
  if (params.textCount === 0) {
    suggestions.push({
      id: "off-coach-txt",
      title: "افزودن تیتر شروع تمیز",
      reason: "ویدیو هنوز هیچ متن یا زیرنویسی روی ثانیه‌های اول ندارد.",
      prompt: "یک تیتر شروع کوتاه و خوانا به فارسی اضافه کن",
    });
  }
  if (params.fxCount === 0) {
    suggestions.push({
      id: "off-coach-color",
      title: "گرم و سینمایی کردن رنگ",
      reason: "یک فیلتر گرم ملایم تصویر ویدیو را یکدست و چشم‌نوازتر می‌کند.",
      prompt: "رنگ ویدیو را گرم و سینمایی کن و ترنزیشن محو نرم بگذار",
    });
  }
  if (params.sfxCount === 0) {
    suggestions.push({
      id: "off-coach-sfx",
      title: "صداگذاری نرم روی برش‌ها",
      reason: "اضافه‌کردن ووش و پاپ ملایم بین پلان‌ها حس حرفه‌ای‌تری می‌دهد.",
      prompt: "روی تغییر پلان‌ها افکت صوتی نرم اضافه کن",
    });
  }
  if (params.segmentCount <= 1 || suggestions.length < 3) {
    suggestions.push({
      id: "off-coach-pace",
      title:
        params.aspectRatio === "9:16"
          ? "ریتم سریع مخصوص عمودی ۹:۱۶"
          : "خلاصه‌سازی و ریتم بهتر",
      reason: "تقسیم ویدیو به چند بخش کوتاه باعث جذب بیشتر مخاطب می‌شود.",
      prompt: "ویدیو را کوتاه و ریتم‌دار کن با زوم نرم روی بخش اصلی",
    });
  }
  return {
    greeting: "پیشنهادهای هوشمند محلی (آفلاین · رایگان و نامحدود) بر اساس پروژه فعلی:",
    suggestions: suggestions.slice(0, 3),
  };
}
