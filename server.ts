import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const AVAILABLE_FILTERS = [
  "none",
  "cinematic",
  "vibrant",
  "vintage",
  "noir",
  "warm",
  "cool",
  "dreamy",
  "contrast",
];

const AVAILABLE_EFFECTS = [
  "none",
  "zoom_in",
  "zoom_out",
  "punch_in",
  "cinematic_zoom",
  "velocity_zoom",
  "whip_pan",
  "motion_blur",
  "shake",
  "glitch",
  "rgb_split",
  "flash",
  "light_leaks",
  "smoke",
  "lightning",
  "explosion",
  "particles",
  "cartoon_meme",
  "vignette",
  "letterbox",
  "blur_pulse",
];

const AVAILABLE_TRANSITIONS = [
  "cut",
  "fade",
  "zoom",
  "flash",
  "wipe_left",
  "wipe_right",
  "whip_left",
  "whip_right",
  "light_leak",
  "glitch",
];

const AVAILABLE_SFX = [
  "whoosh",
  "boom",
  "bass_drop",
  "cinematic_impact",
  "dramatic_hit",
  "riser",
  "pop",
  "badumtss",
  "funny_boing",
  "record_scratch",
  "sad_trombone",
  "levelup",
  "glitch_sfx",
  "suspense",
  "shutter",
  "beep",
  "applause",
  "crowd_cheer",
  "typewriter",
  "rewind",
];

const AVAILABLE_MEMES = [
  "shocked_cat",
  "cool_dog",
  "mind_blown",
  "popcorn_raccoon",
  "side_eye_dog",
  "crying_laugh",
  "evil_genius",
  "chill_chaos",
  "wait_what",
  "to_be_continued",
  "pashmam",
  "verified",
  "rip_card",
  "lets_go",
  "oh_no",
  "like_sub",
  "che_shod",
  "khodaya_shokr",
  "sokoot",
  "bakht",
  "bacheha_in",
  "alaki",
  "khalas",
  "be_khoda",
  "en_emotional_damage",
  "en_bruh",
  "en_wasted",
  "en_no_cap",
  "en_skill_issue",
  "en_sus",
  "en_gg",
  "en_directed_by",
  "stk_fire",
  "stk_100",
  "stk_trophy",
  "stk_skull",
  "stk_crown",
  "stk_alarm",
  "stk_clown",
  "stk_heart",
  "stk_money",
  "stk_star",
];

const AVAILABLE_TEXT_STYLES = [
  "bold_pop",
  "subtitle",
  "lower_third",
  "meme_top",
  "cinematic_title",
  "callout",
  "neon_glow",
  "comic_burst",
  "handwritten_tag",
  "breaking_news",
];

const AVAILABLE_CATEGORIES = [
  "goal",
  "chance",
  "lineup",
  "table",
  "reaction",
  "intro",
  "rules",
  "countdown",
  "climax",
  "fail",
  "laugh",
  "buy",
  "dialogue",
  "other",
];

const AVAILABLE_RAMP_PRESETS = [
  "none",
  "montage",
  "hero_slow",
  "bullet_time",
  "flash_in",
  "flash_out",
  "jump_cut",
];

const AVAILABLE_CHANNEL_MODES = [
  "football",
  "boardgame",
  "eating",
  "jokes",
  "shopping",
  "dubbing",
];

const CHANNEL_MODE_HINTS: Record<string, string> = {
  football:
    "سبک فوتبالی/PES و چالش «نجات منچستر / شیاطین سرخ» با دو دوربین گیم‌پلی + فیس‌کم دونفره. گل‌ها و فرصت‌های حساس را پررنگ کن، روی گل‌ها رمپ hero_slow بگذار، ترکیب و جدول را کوتاه و gameplay_full بگذار.",
  boardgame:
    "سبک بازی رومیزی (Board Games) دونفره/گروهی با تمرکز روی بلوف، کل‌کل، خیانت، سوتی‌ها و برد نهایی. توضیح قوانین را کوتاه یا montage کن و روی خیانت‌ها pip_zoom یا facecam_full با رمپ hero_slow بگذار.",
  eating:
    "سبک چالش «کی سریع‌تر می‌خوره؟» با شمارش معکوس، رقابت تایم‌لپس (رمپ montage یا flash_in)، لحظات گیر کردن و واکنش طنز (hero_slow) و اعلام پرانرژی برنده.",
  jokes:
    "سبک چالش «جوک‌های چرت و پرتی و نخندیدن» با تأکید روی تایمینگ کمدی، سکوت معذب‌کننده (فیلتر noir + رمپ bullet_time)، افکت badumtss/rewind و انفجار خنده دونفره.",
  shopping:
    "سبک چالش «بهترین خرید با کمترین هزینه» با بودجه‌بندی، گشت‌وگذار سریع (رمپ flash_in یا montage)، مقایسه قیمت و فاکتورها با lower_third و معرفی برنده اقتصادی.",
  dubbing:
    "سبک دوبله خنده‌دار فیلم‌های کوتاه با فیلتر سینمایی، کادر letterbox، دیالوگ‌های کمدی، افکت صوتی boom/shutter، رمپ hero_slow روی اوج دیالوگ و پشت‌صحنه خنده در انتها.",
};

const AVAILABLE_CAM_MODES = [
  "pip",
  "pip_zoom",
  "facecam_full",
  "gameplay_full",
];

const EDIT_PLAN_SCHEMA = {
  type: "object",
  properties: {
    summary: {
      type: "string",
      description:
        "خلاصه کوتاه و واضح فارسی از تمام تغییراتی که روی ویدیو اعمال شد (حذف‌ها، نگه‌داشته‌ها، رمپ سرعت، مدت نهایی و افکت‌ها).",
    },
    segments: {
      type: "array",
      description:
        "لیست کامل و بدون هم‌پوشانی سگمنت‌های ویدیو که کل بازه از 0 تا duration را دقیق پوشش می‌دهند.",
      items: {
        type: "object",
        properties: {
          start: { type: "number" },
          end: { type: "number" },
          keep: {
            type: "boolean",
            description: "true برای نگه‌داشتن و false برای حذف کردن این بازه.",
          },
          label: { type: "string" },
          category: { type: "string", enum: AVAILABLE_CATEGORIES },
          camMode: { type: "string", enum: AVAILABLE_CAM_MODES },
          speed: { type: "number" },
          speedRampPreset: { type: "string", enum: AVAILABLE_RAMP_PRESETS },
          filter: { type: "string", enum: AVAILABLE_FILTERS },
          effect: { type: "string", enum: AVAILABLE_EFFECTS },
          transition: { type: "string", enum: AVAILABLE_TRANSITIONS },
          zoomLevel: { type: "number" },
        },
        required: [
          "start",
          "end",
          "keep",
          "label",
          "category",
          "camMode",
          "speed",
          "speedRampPreset",
          "filter",
          "effect",
          "transition",
          "zoomLevel",
        ],
      },
    },
    sfxEvents: {
      type: "array",
      items: {
        type: "object",
        properties: {
          time: { type: "number" },
          sfxId: { type: "string", enum: AVAILABLE_SFX },
          volume: { type: "number" },
          label: { type: "string" },
        },
        required: ["time", "sfxId", "volume", "label"],
      },
    },
    memeEvents: {
      type: "array",
      items: {
        type: "object",
        properties: {
          start: { type: "number" },
          end: { type: "number" },
          memeId: { type: "string", enum: AVAILABLE_MEMES },
          caption: { type: "string" },
          x: { type: "number" },
          y: { type: "number" },
          scale: { type: "number" },
          animation: {
            type: "string",
            enum: ["pop", "bounce", "shake", "slide", "fade"],
          },
        },
        required: [
          "start",
          "end",
          "memeId",
          "caption",
          "x",
          "y",
          "scale",
          "animation",
        ],
      },
    },
    textOverlays: {
      type: "array",
      items: {
        type: "object",
        properties: {
          start: { type: "number" },
          end: { type: "number" },
          text: { type: "string" },
          style: { type: "string", enum: AVAILABLE_TEXT_STYLES },
          x: { type: "number" },
          y: { type: "number" },
          scale: { type: "number" },
        },
        required: ["start", "end", "text", "style", "x", "y", "scale"],
      },
    },
    imageSuggestions: {
      type: "array",
      description:
        "حداکثر ۲ پیشنهاد عکس طنز یا توضیحی برای نمایش در لحظات حساس ویدیو؛ این عکس‌ها ساخته نمی‌شوند تا کاربر خودش اجازه بدهد.",
      items: {
        type: "object",
        properties: {
          time: { type: "number" },
          duration: { type: "number" },
          title: { type: "string" },
          caption: { type: "string" },
          reason: { type: "string" },
          visualPrompt: { type: "string" },
          includeHosts: { type: "boolean" },
        },
        required: ["time", "duration", "title", "caption", "reason", "visualPrompt", "includeHosts"],
      },
    },
  },
  required: ["summary", "segments", "sfxEvents", "memeEvents", "textOverlays"],
};

interface SegmentInput {
  start: number;
  end: number;
  keep: boolean;
  label?: string;
}

interface KeyframeInput {
  time: number;
  dataUrl: string;
}

function buildServerRampPoints(preset: string) {
  switch (preset) {
    case "hero_slow":
      return [
        { position: 0, speed: 2.0 },
        { position: 0.32, speed: 1.8 },
        { position: 0.55, speed: 0.45 },
        { position: 0.85, speed: 0.5 },
        { position: 1, speed: 1.0 },
      ];
    case "montage":
      return [
        { position: 0, speed: 2.4 },
        { position: 0.25, speed: 1.1 },
        { position: 0.5, speed: 0.5 },
        { position: 0.75, speed: 1.2 },
        { position: 1, speed: 2.4 },
      ];
    case "bullet_time":
      return [
        { position: 0, speed: 1.6 },
        { position: 0.28, speed: 0.35 },
        { position: 0.72, speed: 0.35 },
        { position: 1, speed: 1.6 },
      ];
    case "flash_in":
      return [
        { position: 0, speed: 0.5 },
        { position: 0.4, speed: 0.85 },
        { position: 1, speed: 2.5 },
      ];
    case "flash_out":
      return [
        { position: 0, speed: 2.5 },
        { position: 0.6, speed: 0.85 },
        { position: 1, speed: 0.5 },
      ];
    case "jump_cut":
      return [
        { position: 0, speed: 1.8 },
        { position: 0.25, speed: 0.75 },
        { position: 0.5, speed: 2.2 },
        { position: 0.75, speed: 0.65 },
        { position: 1, speed: 1.5 },
      ];
    default:
      return null;
  }
}

function buildSpeedRampObject(presetRaw: unknown) {
  const preset = AVAILABLE_RAMP_PRESETS.includes(String(presetRaw))
    ? String(presetRaw)
    : "none";
  if (preset === "none") return undefined;
  const points = buildServerRampPoints(preset);
  if (!points) return undefined;
  return {
    enabled: true,
    preset,
    startSpeed: points[0].speed,
    endSpeed: points[points.length - 1].speed,
    curve: "smooth",
    points,
  };
}

function validateSafeDataUrl(raw: unknown): { mimeType: string; data: string } | null {
  if (typeof raw !== "string") return null;
  const match = raw.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=\s]+)$/);
  if (!match) return null;
  const base64Clean = match[2].replace(/\s+/g, "");
  if (base64Clean.length > 6_000_000) return null; // ~4.5 MB cap per ref image
  return { mimeType: match[1], data: base64Clean };
}

function normalizeSegments(raw: unknown[], duration: number) {
  const safeDuration = Math.max(0.5, Number(duration) || 24);
  const items = Array.isArray(raw) ? raw : [];

  const cleaned = items
    .map((item) => {
      const s = item as Record<string, unknown>;
      const start = Math.max(0, Math.min(safeDuration, Number(s.start) || 0));
      const end = Math.max(start, Math.min(safeDuration, Number(s.end) || 0));
      if (end - start < 0.15) return null;
      const speedVal = Number(s.speed);
      const speed =
        Number.isFinite(speedVal) && speedVal >= 0.4 && speedVal <= 3
          ? Number(speedVal.toFixed(2))
          : 1;
      const zoomVal = Number(s.zoomLevel);
      const zoomLevel =
        Number.isFinite(zoomVal) && zoomVal >= 1 && zoomVal <= 2.2
          ? Number(zoomVal.toFixed(2))
          : 1;
      const speedRamp = buildSpeedRampObject(s.speedRampPreset);
      return {
        start: Number(start.toFixed(2)),
        end: Number(end.toFixed(2)),
        keep: typeof s.keep === "boolean" ? s.keep : true,
        label:
          typeof s.label === "string" && s.label.trim()
            ? s.label.trim().slice(0, 48)
            : "بخش ویدیو",
        category: AVAILABLE_CATEGORIES.includes(String(s.category))
          ? String(s.category)
          : "other",
        camMode: AVAILABLE_CAM_MODES.includes(String(s.camMode))
          ? String(s.camMode)
          : "pip",
        speed,
        ...(speedRamp ? { speedRamp } : {}),
        filter: AVAILABLE_FILTERS.includes(String(s.filter))
          ? String(s.filter)
          : "none",
        effect: AVAILABLE_EFFECTS.includes(String(s.effect))
          ? String(s.effect)
          : "none",
        transition: AVAILABLE_TRANSITIONS.includes(String(s.transition))
          ? String(s.transition)
          : "cut",
        zoomLevel,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)
    .sort((a, b) => a.start - b.start);

  if (cleaned.length === 0) {
    return [
      {
        start: 0,
        end: Number(safeDuration.toFixed(2)),
        keep: true,
        label: "کل ویدیو",
        category: "other",
        camMode: "pip",
        speed: 1,
        filter: "none",
        effect: "none",
        transition: "cut",
        zoomLevel: 1,
      },
    ];
  }

  // Ensure continuous non-overlapping coverage from 0 to duration
  const normalized: typeof cleaned = [];
  let cursor = 0;

  for (const seg of cleaned) {
    if (seg.start > cursor + 0.15) {
      normalized.push({
        start: Number(cursor.toFixed(2)),
        end: Number(seg.start.toFixed(2)),
        keep: false,
        label: "بخش حذف‌شده میانی",
        category: "other",
        camMode: "pip",
        speed: 1,
        filter: "none",
        effect: "none",
        transition: "cut",
        zoomLevel: 1,
      });
    }
    const clampedStart = Math.max(cursor, seg.start);
    if (seg.end > clampedStart + 0.15) {
      normalized.push({
        ...seg,
        start: Number(clampedStart.toFixed(2)),
        end: Number(seg.end.toFixed(2)),
      });
      cursor = seg.end;
    }
  }

  if (cursor < safeDuration - 0.15) {
    normalized.push({
      start: Number(cursor.toFixed(2)),
      end: Number(safeDuration.toFixed(2)),
      keep: true,
      label: "پایان ویدیو",
      category: "other",
      camMode: "pip",
      speed: 1,
      filter: "none",
      effect: "none",
      transition: "cut",
      zoomLevel: 1,
    });
  }

  // Make sure at least one segment is kept
  if (normalized.every((s) => !s.keep)) {
    normalized[0].keep = true;
  }

  return normalized;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "20mb" }));

  app.post("/api/ai-edit", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        res.status(500).json({
          error:
            "کلید API هوش مصنوعی تنظیم نشده است. لطفاً کلید GEMINI_API_KEY را در تنظیمات پروژه (Settings > Secrets) بررسی کنید.",
        });
        return;
      }

      const {
        prompt,
        duration,
        segments,
        keyframes,
        styleHint,
        videoTitle,
        targetMinutes,
        keepPriorities,
        channelMode,
      } = req.body as {
        prompt?: string;
        duration?: number;
        segments?: SegmentInput[];
        keyframes?: KeyframeInput[];
        styleHint?: string;
        videoTitle?: string;
        targetMinutes?: number;
        keepPriorities?: string;
        channelMode?: string;
      };

      const activeChannelMode = AVAILABLE_CHANNEL_MODES.includes(String(channelMode))
        ? String(channelMode)
        : "football";
      const channelHint =
        CHANNEL_MODE_HINTS[activeChannelMode] || CHANNEL_MODE_HINTS.football;

      const userPrompt = (prompt || "").trim().slice(0, 1800);
      const videoDuration = Math.max(1, Number(duration) || 60);
      const isLongVideo = videoDuration >= 600; // >= 10 min
      const targetSec =
        typeof targetMinutes === "number" && targetMinutes > 0
          ? Math.min(videoDuration, targetMinutes * 60)
          : isLongVideo
          ? Math.min(videoDuration, 900)
          : videoDuration;

      if (!userPrompt) {
        res.status(400).json({
          error: "لطفاً دستور تدوین خود را بنویسید.",
        });
        return;
      }

      const fmtClock = (sec: number) => {
        const h = Math.floor(sec / 3600);
        const m = Math.floor((sec % 3600) / 60);
        const s = Math.floor(sec % 60);
        return h > 0
          ? `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
          : `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
      };

      const currentSegmentsText = Array.isArray(segments)
        ? segments
            .map(
              (s, i) =>
                `#${i + 1}: از ${fmtClock(Number(s.start))} (${Number(s.start).toFixed(0)}s) تا ${fmtClock(Number(s.end))} (${Number(s.end).toFixed(0)}s) | وضعیت فعلی: ${s.keep ? "نگه‌داشته" : "حذف‌شده"} | برچسب: ${s.label || "صحنه"}`
            )
            .join("\n")
        : `کل ویدیو از 0s تا ${videoDuration.toFixed(1)}s`;

      const systemInstruction = `تو یک تدوینگر حرفه‌ای یوتیوب برای یک کانال ایرانی پرانرژی هستی که هم ویدیوهای فوتبال/PES و هم ویدیوهای چالش و طنز (بازی رومیزی، کی سریع‌تر می‌خوره، جوک‌های چرت، بهترین خرید اقتصادی، دوبله خنده‌دار فیلم کوتاه) می‌سازد.
حالت فعال کانال: ${channelHint}
وظیفه تو این است که بر اساس دستور و زمان‌های فارسی کاربر، یک نقشه تدوین دقیق، پرانرژی و غیرمخرب (Edit Decision List) با نسبت 16:9 بسازی.
قوانین حیاتی:
1. هدف مدت زمان و حفظ داستان ویدیو:
   - خروجی نهایی حدود ${Math.round(targetSec / 60)} دقیقه باشد، اما هیچ اتفاق مهم، اوج هیجان، شوخی، باخت یا واکنش خنده‌دار صرفاً برای رسیدن به عدد دقیق حذف نشود!
   - قسمت‌های تکراری، سکوت‌های طولانی و لحظات خسته‌کننده را keep: false بگذار تا در لیست «حذف‌شده‌ها» قابل بازگردانی باشد.
   - تمام بازه 0 تا ${videoDuration.toFixed(2)} ثانیه بدون هم‌پوشانی پوشش داده شود.
2. چیدمان هوشمند دو دوربین (camMode):
   - "pip": حالت استاندارد (تصویر اصلی تمام‌صفحه + تصویر کوچک فیس‌کم دونفره در گوشه پایین).
   - "pip_zoom": در لحظات حساس، بلوف، موقعیت خطرناک و شوخی‌های خنده‌دار که می‌خواهیم واکنش چهره بزرگ‌تر دیده شود.
   - "facecam_full": برای مقدمه، ری‌اکشن‌های انفجاری خنده، جوک‌ها و لحظات پرحرارت.
   - "gameplay_full": روی صفحه ترکیب تیم، جدول لیگ، فاکتور یا صحنه فیلم کوتاه که نباید گوشه تصویر زیر فیس‌کم پنهان شود.
3. تغییر سرعت تدریجی (speedRampPreset):
   - "none": سرعت ثابت.
   - "hero_slow": سریع تا قبل اوج و اسلوموشن روی لحظه حساس (گل، خیانت، دیالوگ مهم).
   - "montage": سریع ← آرام ← سریع برای چیدن مهره‌ها، غذا خوردن یا خرید.
   - "bullet_time": اسلوموشن عمیق وسط صحنه برای سکوت بعد جوک یا سوتی بزرگ.
   - "flash_in": شروع آرام و اوج پرسرعت.
   - "flash_out": شتاب اولیه و فرود نرم.
   - "jump_cut": موج ریتمیک برای طنز.
4. پیشنهاد عکس با اجازه کاربر (imageSuggestions):
   - می‌توانی ۱ تا ۲ ایده عکس جالب و طنز (توضیحی یا کارتونی/میم‌مانند) در imageSuggestions پیشنهاد بدهی تا موضوع ویدیو را بهتر توضیح دهد (مثلاً پوستر بامزه با شما و رفیقتون، نمودار خنده‌دار، مقایسه قیمت، واکنش اغراق‌آمیز).
   - این عکس‌ها خودکار ساخته نمی‌شوند و قبل از ساخت از کاربر اجازه گرفته می‌شود. فیلد visualPrompt را به انگلیسی واضح و خلاقانه بنویس و includeHosts را true بگذار اگر عکس با چهره میزبان و دوستش جذاب‌تر می‌شود.
5. شناسه‌های مجاز:
   - category: ${AVAILABLE_CATEGORIES.join(", ")}
   - camMode: ${AVAILABLE_CAM_MODES.join(", ")}
   - speedRampPreset: ${AVAILABLE_RAMP_PRESETS.join(", ")}
   - filter: ${AVAILABLE_FILTERS.join(", ")}
   - effect: ${AVAILABLE_EFFECTS.join(", ")}
   - transition: ${AVAILABLE_TRANSITIONS.join(", ")}
   - sfxId: ${AVAILABLE_SFX.join(", ")}
   - memeId: ${AVAILABLE_MEMES.join(", ")}
   - style متن: ${AVAILABLE_TEXT_STYLES.join(", ")}
6. در summary به فارسی توضیح بده چطور ویدیو و دو دوربین را چیدی، کجا رمپ سرعت گذاشتی، چه جاهایی حذف شدند و مدت نهایی چقدر است.`;

      const textBlock = [
        `حالت کانال: ${activeChannelMode}`,
        `نام ویدیو: ${videoTitle || "ویدیوی کاربر"}`,
        `مدت کل ویدیو: ${fmtClock(videoDuration)} (${videoDuration.toFixed(1)} ثانیه)`,
        isLongVideo
          ? `مدت هدف خروجی یوتیوب: حدود ${Math.round(targetSec / 60)} دقیقه (${Math.round(targetSec)} ثانیه)`
          : "",
        keepPriorities ? `اولویت‌های نگه‌داشتن کاربر: ${keepPriorities}` : "",
        styleHint ? `سبک پیشنهادی: ${styleHint}` : "",
        `وضعیت فعلی سگمنت‌های تایم‌لاین:\n${currentSegmentsText}`,
        `دستور کاربر:\n${userPrompt}`,
      ]
        .filter(Boolean)
        .join("\n\n");

      const contentBlocks: Array<
        | { type: "text"; text: string }
        | { type: "image"; mime_type: string; data: string }
      > = [];

      if (Array.isArray(keyframes) && keyframes.length > 0) {
        const limited = keyframes.slice(0, 6);
        for (const kf of limited) {
          const match =
            typeof kf.dataUrl === "string"
              ? kf.dataUrl.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/)
              : null;
          if (match) {
            contentBlocks.push({
              type: "image",
              mime_type: match[1],
              data: match[2],
            });
            contentBlocks.push({
              type: "text",
              text: `[فریم ویدیو در ثانیه ${Number(kf.time || 0).toFixed(1)}]`,
            });
          }
        }
      }

      contentBlocks.push({ type: "text", text: textBlock });

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        system_instruction: systemInstruction,
        input: contentBlocks,
        store: false,
        generation_config: {
          thinking_level: "low",
        },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: EDIT_PLAN_SCHEMA,
        },
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({
          error: "پاسخ معتبری از دستیار تدوین دریافت نشد. دوباره تلاش کنید.",
        });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        const match = rawText.match(/\{[\s\S]*\}/);
        if (!match) {
          res.status(502).json({
            error: "ساختار پاسخ هوش مصنوعی قابل خواندن نبود. دوباره تلاش کنید.",
          });
          return;
        }
        parsed = JSON.parse(match[0]);
      }

      const normalizedSegments = normalizeSegments(
        parsed.segments as unknown[],
        videoDuration
      );

      const sfxEvents = (Array.isArray(parsed.sfxEvents) ? parsed.sfxEvents : [])
        .map((item, idx) => {
          const e = item as Record<string, unknown>;
          const sfxId = AVAILABLE_SFX.includes(String(e.sfxId))
            ? String(e.sfxId)
            : "whoosh";
          return {
            id: `ai-sfx-${Date.now()}-${idx}`,
            time: Number(
              Math.max(0, Math.min(videoDuration - 0.1, Number(e.time) || 0)).toFixed(2)
            ),
            sfxId,
            volume: Math.max(0.15, Math.min(1, Number(e.volume) || 0.75)),
            label:
              typeof e.label === "string" && e.label.trim()
                ? e.label.trim().slice(0, 32)
                : sfxId,
          };
        })
        .slice(0, 24);

      const memeEvents = (
        Array.isArray(parsed.memeEvents) ? parsed.memeEvents : []
      )
        .map((item, idx) => {
          const m = item as Record<string, unknown>;
          const start = Math.max(
            0,
            Math.min(videoDuration - 0.3, Number(m.start) || 0)
          );
          const end = Math.max(
            start + 0.6,
            Math.min(videoDuration, Number(m.end) || start + 2.2)
          );
          const memeId = AVAILABLE_MEMES.includes(String(m.memeId))
            ? String(m.memeId)
            : "shocked_cat";
          const allowedAnim = ["pop", "bounce", "shake", "slide", "fade"];
          return {
            id: `ai-meme-${Date.now()}-${idx}`,
            start: Number(start.toFixed(2)),
            end: Number(end.toFixed(2)),
            memeId,
            caption:
              typeof m.caption === "string" ? m.caption.trim().slice(0, 60) : "",
            x: Math.max(0.12, Math.min(0.88, Number(m.x) || 0.5)),
            y: Math.max(0.15, Math.min(0.85, Number(m.y) || 0.5)),
            scale: Math.max(0.5, Math.min(1.6, Number(m.scale) || 0.95)),
            animation: allowedAnim.includes(String(m.animation))
              ? String(m.animation)
              : "pop",
          };
        })
        .slice(0, 14);

      const textOverlays = (
        Array.isArray(parsed.textOverlays) ? parsed.textOverlays : []
      )
        .map((item, idx) => {
          const t = item as Record<string, unknown>;
          const start = Math.max(
            0,
            Math.min(videoDuration - 0.3, Number(t.start) || 0)
          );
          const end = Math.max(
            start + 0.6,
            Math.min(videoDuration, Number(t.end) || start + 2.4)
          );
          const text = typeof t.text === "string" ? t.text.trim().slice(0, 90) : "";
          if (!text) return null;
          return {
            id: `ai-txt-${Date.now()}-${idx}`,
            start: Number(start.toFixed(2)),
            end: Number(end.toFixed(2)),
            text,
            style: AVAILABLE_TEXT_STYLES.includes(String(t.style))
              ? String(t.style)
              : "bold_pop",
            x: Math.max(0.15, Math.min(0.85, Number(t.x) || 0.5)),
            y: Math.max(0.12, Math.min(0.9, Number(t.y) || 0.8)),
            scale: Math.max(0.65, Math.min(1.6, Number(t.scale) || 1)),
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .slice(0, 18);

      const imageSuggestions = (
        Array.isArray(parsed.imageSuggestions) ? parsed.imageSuggestions : []
      )
        .map((item, idx) => {
          const img = item as Record<string, unknown>;
          const title = typeof img.title === "string" ? img.title.trim().slice(0, 60) : "";
          const visualPrompt =
            typeof img.visualPrompt === "string"
              ? img.visualPrompt.trim().slice(0, 500)
              : "";
          if (!title || !visualPrompt) return null;
          return {
            id: `img-sug-${Date.now()}-${idx}`,
            time: Number(
              Math.max(0, Math.min(videoDuration - 0.5, Number(img.time) || 0)).toFixed(2)
            ),
            duration: Number(
              Math.max(1.5, Math.min(6, Number(img.duration) || 3)).toFixed(1)
            ),
            title,
            caption:
              typeof img.caption === "string" ? img.caption.trim().slice(0, 50) : title,
            reason:
              typeof img.reason === "string"
                ? img.reason.trim().slice(0, 140)
                : "برای توضیح بهتر و بامزه‌تر کردن این لحظه",
            visualPrompt,
            includeHosts: typeof img.includeHosts === "boolean" ? img.includeHosts : true,
            status: "pending",
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .slice(0, 3);

      res.json({
        summary:
          typeof parsed.summary === "string" && parsed.summary.trim()
            ? parsed.summary.trim()
            : "نقشه تدوین جدید با موفقیت اعمال شد.",
        segments: normalizedSegments,
        sfxEvents,
        memeEvents,
        textOverlays,
        imageSuggestions,
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj?.status === "number" ? errObj.status : 500;
      const msg = errObj?.message || "خطا در ارتباط با سرویس هوش مصنوعی.";
      let friendly = `خطا در پردازش دستور تدوین: ${msg}`;
      if (status === 400 && /API_KEY/i.test(msg)) {
        friendly =
          "کلید API نامعتبر است. لطفاً کلید GEMINI_API_KEY را در بخش Settings > Secrets بررسی کنید.";
      } else if (status === 403) {
        friendly =
          "دسترسی به API مجاز نیست. لطفاً کلید خود را در بخش Settings > Secrets بررسی کنید.";
      } else if (status === 429) {
        friendly =
          "سهمیه درخواست‌های API موقتاً تمام شده است. چند لحظه صبر کنید یا پلن خود را در Settings > Secrets بررسی کنید.";
      }
      console.error("[/api/ai-edit error]", status, msg);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: friendly,
      });
    }
  });

  app.post("/api/ai-subtitles", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        res.status(500).json({
          error:
            "کلید API هوش مصنوعی تنظیم نشده است. لطفاً کلید GEMINI_API_KEY را در Settings > Secrets بررسی کنید.",
        });
        return;
      }

      const { audioBase64, mimeType, duration, style, topicHint } = req.body as {
        audioBase64?: string;
        mimeType?: string;
        duration?: number;
        style?: string;
        topicHint?: string;
      };

      const videoDuration = Math.max(2, Number(duration) || 24);
      const captionStyle = AVAILABLE_TEXT_STYLES.includes(String(style))
        ? String(style)
        : "subtitle";

      let transcriptText = "";

      if (audioBase64 && mimeType) {
        const transInteraction = await audioAi.interactions.create({
          model: "gemini-3.5-transcribe",
          input: [
            {
              type: "audio",
              data: audioBase64,
              mime_type: mimeType,
            },
            {
              type: "text",
              text: "این فایل صوتی را دقیق و کامل به زبان فارسی رونویسی کن. فقط متن گفته‌شده را برگردان.",
            },
          ],
          store: false,
        });
        transcriptText = transInteraction.output_text?.trim() || "";
      }

      if (!transcriptText && !topicHint?.trim()) {
        res.status(400).json({
          error:
            "صدای قابل تشخیص در ویدیو پیدا نشد یا متنی وارد نشده است. می‌توانید یک فایل ویدیویی باصدا آپلود کنید یا موضوع ویدیو را برای ساخت زیرنویس بنویسید.",
        });
        return;
      }

      const subSchema = {
        type: "object",
        properties: {
          subtitles: {
            type: "array",
            items: {
              type: "object",
              properties: {
                start: { type: "number" },
                end: { type: "number" },
                text: { type: "string" },
                style: { type: "string", enum: AVAILABLE_TEXT_STYLES },
              },
              required: ["start", "end", "text", "style"],
            },
          },
          transcript: { type: "string" },
        },
        required: ["subtitles", "transcript"],
      };

      const subPrompt = transcriptText
        ? `این متن گفتار یک ویدیوی یوتیوبی است (مدت کل: ${videoDuration.toFixed(1)} ثانیه).
آن را به زیرنویس‌های کوتاه، خوانا، دقیق و پرانرژی فارسی (حداکثر ۶ تا ۸ کلمه در هر زیرنویس) تقسیم کن و زمان‌بندی منطقی بین 0 تا ${videoDuration.toFixed(1)} ثانیه بده.
استایل پیشنهادی: ${captionStyle}.
متن گفتار:\n${transcriptText}`
        : `برای یک ویدیوی یوتیوبی چالشی و سرگرم‌کننده با موضوع زیر (مدت کل: ${videoDuration.toFixed(1)} ثانیه)، زیرنویس‌های جذاب، پرانرژی و کوتاه فارسی (هر کدام ۳ تا ۶ کلمه) در کل بازه زمانی بچین.
استایل پیشنهادی: ${captionStyle}.
موضوع:\n${topicHint?.trim()}`;

      const subInteraction = await ai.interactions.create({
        model: "gemini-helium",
        system_instruction:
          "تو متخصص زیرنویس فارسی یوتیوب برای کانال‌های چالشی و سرگرمی هستی. فقط خروجی JSON معتبر برگردان.",
        input: subPrompt,
        store: false,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: subSchema,
        },
      });

      const raw = subInteraction.output_text?.trim();
      if (!raw) {
        res.status(502).json({
          error: "پاسخ معتبری برای زیرنویس دریافت نشد.",
        });
        return;
      }

      const parsed = JSON.parse(raw) as {
        subtitles?: Array<{
          start: number;
          end: number;
          text: string;
          style?: string;
        }>;
        transcript?: string;
      };

      const overlays = (Array.isArray(parsed.subtitles) ? parsed.subtitles : [])
        .map((item, idx) => {
          const start = Math.max(
            0,
            Math.min(videoDuration - 0.3, Number(item.start) || 0)
          );
          const end = Math.max(
            start + 0.5,
            Math.min(videoDuration, Number(item.end) || start + 2)
          );
          const text = String(item.text || "").trim().slice(0, 95);
          if (!text) return null;
          const st = AVAILABLE_TEXT_STYLES.includes(String(item.style))
            ? String(item.style)
            : captionStyle;
          return {
            id: `aisub-${Date.now()}-${idx}`,
            start: Number(start.toFixed(2)),
            end: Number(end.toFixed(2)),
            text,
            style: st,
            x: 0.5,
            y: st === "bold_pop" ? 0.78 : 0.86,
            scale: st === "bold_pop" ? 1.05 : 1,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .slice(0, 48);

      res.json({
        transcript: transcriptText || parsed.transcript || "",
        subtitles: overlays,
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj?.status === "number" ? errObj.status : 500;
      const msg = errObj?.message || "خطا در تولید زیرنویس فارسی.";
      console.error("[/api/ai-subtitles error]", status, msg);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: `خطا در ساخت زیرنویس هوشمند: ${msg}`,
      });
    }
  });

  // Step 1 of permission-first AI image flow: propose ideas WITHOUT generating images
  app.post("/api/suggest-images", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        res.status(500).json({
          error:
            "کلید API هوش مصنوعی تنظیم نشده است. لطفاً کلید GEMINI_API_KEY را در Settings > Secrets بررسی کنید.",
        });
        return;
      }

      const {
        channelMode,
        videoTitle,
        segmentLabel,
        currentTime,
        duration,
        topicNote,
        hasHostPhotos,
      } = req.body as {
        channelMode?: string;
        videoTitle?: string;
        segmentLabel?: string;
        currentTime?: number;
        duration?: number;
        topicNote?: string;
        hasHostPhotos?: boolean;
      };

      const activeChannelMode = AVAILABLE_CHANNEL_MODES.includes(String(channelMode))
        ? String(channelMode)
        : "football";
      const channelHint =
        CHANNEL_MODE_HINTS[activeChannelMode] || CHANNEL_MODE_HINTS.football;
      const safeDuration = Math.max(1, Number(duration) || 60);
      const safeTime = Math.max(0, Math.min(safeDuration - 0.5, Number(currentTime) || 0));
      const cleanNote = typeof topicNote === "string" ? topicNote.trim().slice(0, 400) : "";

      const suggestSchema = {
        type: "object",
        properties: {
          suggestions: {
            type: "array",
            items: {
              type: "object",
              properties: {
                time: { type: "number" },
                duration: { type: "number" },
                title: { type: "string" },
                caption: { type: "string" },
                reason: { type: "string" },
                visualPrompt: { type: "string" },
                includeHosts: { type: "boolean" },
              },
              required: [
                "time",
                "duration",
                "title",
                "caption",
                "reason",
                "visualPrompt",
                "includeHosts",
              ],
            },
          },
        },
        required: ["suggestions"],
      };

      const promptText = [
        `حالت کانال یوتیوب: ${activeChannelMode} (${channelHint})`,
        `نام ویدیو: ${(videoTitle || "ویدیوی یوتیوب").slice(0, 120)}`,
        `بخش فعلی روی تایم‌لاین: ${(segmentLabel || "صحنه اصلی").slice(0, 80)} در ثانیه ${safeTime.toFixed(1)} از ${safeDuration.toFixed(1)}`,
        hasHostPhotos
          ? "کاربر عکس خودش و/یا رفیقش را آپلود کرده است و می‌توانید در پیشنهاد از ترکیب چهره آن‌ها در صحنه طنز/توضیحی استفاده کنید."
          : "کاربر هنوز عکس مرجع خودش را آپلود نکرده، اما می‌تواند قبل از تأیید آپلود کند.",
        cleanNote ? `درخواست یا موضوع کاربر: ${cleanNote}` : "",
        "دقیقاً ۲ پیشنهاد عکس خلاقانه، خنده‌دار و توضیحی (نه لوگو و نه متن ریز) برای توضیح بهتر این موضوع بده. title, caption, reason به فارسی خودمانی و جذاب باشند و visualPrompt به انگلیسی دقیق برای مدل تصویرساز باشد.",
      ]
        .filter(Boolean)
        .join("\n");

      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        system_instruction:
          "تو کارگردان هنری یک کانال طنز و چالش یوتیوب هستی. هیچ عکسی نمی‌سازی؛ فقط پیشنهاد عکس‌های بامزه و توضیحی می‌دهی تا کاربر خودش اول اجازه دهد.",
        input: promptText,
        store: false,
        generation_config: { thinking_level: "low" },
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: suggestSchema,
        },
      });

      const raw = interaction.output_text?.trim();
      if (!raw) {
        res.status(502).json({ error: "پیشنهاد تصویری دریافت نشد." });
        return;
      }

      const parsed = JSON.parse(raw) as { suggestions?: Array<Record<string, unknown>> };
      const suggestions = (Array.isArray(parsed.suggestions) ? parsed.suggestions : [])
        .map((img, idx) => {
          const title = typeof img.title === "string" ? img.title.trim().slice(0, 60) : "";
          const visualPrompt =
            typeof img.visualPrompt === "string"
              ? img.visualPrompt.trim().slice(0, 500)
              : "";
          if (!title || !visualPrompt) return null;
          return {
            id: `img-sug-${Date.now()}-${idx}`,
            time: Number(
              Math.max(0, Math.min(safeDuration - 0.5, Number(img.time) || safeTime)).toFixed(2)
            ),
            duration: Number(
              Math.max(1.5, Math.min(6, Number(img.duration) || 3)).toFixed(1)
            ),
            title,
            caption:
              typeof img.caption === "string" ? img.caption.trim().slice(0, 50) : title,
            reason:
              typeof img.reason === "string"
                ? img.reason.trim().slice(0, 140)
                : "برای توضیح بهتر و بامزه‌تر کردن این لحظه",
            visualPrompt,
            includeHosts: typeof img.includeHosts === "boolean" ? img.includeHosts : Boolean(hasHostPhotos),
            status: "pending",
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null)
        .slice(0, 3);

      res.json({ suggestions });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj?.status === "number" ? errObj.status : 500;
      const msg = errObj?.message || "خطا در پیشنهاد عکس هوشمند.";
      console.error("[/api/suggest-images error]", status, msg);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: `خطا در دریافت پیشنهاد عکس: ${msg}`,
      });
    }
  });

  // Step 2 of permission-first AI image flow: generate ONLY after explicit user approval
  app.post("/api/generate-image", async (req, res) => {
    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
        res.status(500).json({
          error:
            "کلید API هوش مصنوعی تنظیم نشده است. لطفاً کلید GEMINI_API_KEY را در Settings > Secrets بررسی کنید.",
        });
        return;
      }

      const { approved, visualPrompt, referenceImages } = req.body as {
        approved?: boolean;
        visualPrompt?: string;
        referenceImages?: Array<{ label?: string; role?: string; dataUrl?: string }>;
      };

      if (approved !== true) {
        res.status(400).json({
          error: "برای ساخت تصویر، ابتدا باید اجازه شما ثبت شود.",
        });
        return;
      }

      const prompt = typeof visualPrompt === "string" ? visualPrompt.trim().slice(0, 800) : "";
      if (!prompt) {
        res.status(400).json({ error: "توضیح تصویر (پرامپت) خالی است." });
        return;
      }

      const contentBlocks: Array<
        | { type: "text"; text: string }
        | { type: "image"; mime_type: string; data: string }
      > = [];

      let validRefCount = 0;
      if (Array.isArray(referenceImages)) {
        for (const ref of referenceImages.slice(0, 3)) {
          const parsedImg = validateSafeDataUrl(ref?.dataUrl);
          if (parsedImg) {
            contentBlocks.push({
              type: "image",
              mime_type: parsedImg.mimeType,
              data: parsedImg.data,
            });
            validRefCount += 1;
          }
        }
      }

      const fullPrompt =
        validRefCount > 0
          ? `Using the uploaded reference person photo(s) faithfully for likeness, create a funny, expressive, crisp YouTube reaction sticker/illustration that clearly explains the scene. Clean composition, vibrant lighting, no tiny unreadable text. Scene: ${prompt}`
          : `Create a funny, expressive, crisp YouTube reaction illustration/sticker that clearly explains the scene. Clean composition, vibrant studio lighting, no tiny unreadable text. Scene: ${prompt}`;

      contentBlocks.push({ type: "text", text: fullPrompt });

      const interaction = await ai.interactions.create({
        model: "gemini-3.1-flash-lite-image",
        input: contentBlocks,
        response_format: {
          type: "image",
          aspect_ratio: "1:1",
        },
        store: false,
      });

      const outImg = interaction.output_image;
      if (!outImg?.data) {
        res.status(502).json({
          error: "تصویری از سرویس تولید نشد. لطفاً دوباره امتحان کنید.",
        });
        return;
      }

      const mimeType =
        outImg.mime_type === "image/jpeg" ||
        outImg.mime_type === "image/png" ||
        outImg.mime_type === "image/webp"
          ? outImg.mime_type
          : "image/png";

      res.json({
        imageUrl: `data:${mimeType};base64,${outImg.data}`,
      });
    } catch (error: unknown) {
      const errObj = error as { status?: number; message?: string };
      const status = typeof errObj?.status === "number" ? errObj.status : 500;
      const msg = errObj?.message || "خطا در ساخت تصویر.";
      let friendly = `خطا در ساخت تصویر: ${msg}`;
      if (status === 429) {
        friendly =
          "سهمیه ساخت تصویر هوش مصنوعی تکمیل شده یا نیاز به کلید با پلن پولی در بخش Settings > Secrets دارد.";
      } else if (status === 403 || (status === 400 && /API_KEY/i.test(msg))) {
        friendly =
          "کلید API دسترسی ساخت تصویر ندارد. لطفاً کلید دارای مجوز را در Settings > Secrets بررسی کنید.";
      }
      console.error("[/api/generate-image error]", status, msg);
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: friendly,
      });
    }
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Build not found");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Tadvingar studio server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
