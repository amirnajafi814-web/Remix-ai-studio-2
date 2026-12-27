import type {
  ChannelModeId,
  EffectId,
  EditorState,
  FilterId,
  MemeId,
  SfxId,
  TextStyleId,
  TransitionId,
} from "../types/editor";
import { createSpeedRampFromPreset } from "../utils/speedRamp";

export interface FilterPreset {
  id: FilterId;
  name: string;
  css: string;
  tint?: string;
  swatch: string;
}

export const FILTER_PRESETS: FilterPreset[] = [
  {
    id: "none",
    name: "اصلی",
    css: "none",
    swatch: "from-slate-600 to-slate-800",
  },
  {
    id: "cinematic",
    name: "سینمایی",
    css: "contrast(1.16) saturate(0.88) brightness(0.96)",
    tint: "rgba(18, 52, 74, 0.16)",
    swatch: "from-cyan-900 to-amber-700",
  },
  {
    id: "vibrant",
    name: "پررنگ وایرال",
    css: "saturate(1.38) contrast(1.12) brightness(1.04)",
    swatch: "from-orange-500 to-pink-600",
  },
  {
    id: "vintage",
    name: "نوستالژیک",
    css: "sepia(0.38) contrast(0.95) brightness(1.02) saturate(0.85)",
    tint: "rgba(180, 120, 60, 0.12)",
    swatch: "from-amber-700 to-stone-700",
  },
  {
    id: "noir",
    name: "سیاه و سفید",
    css: "grayscale(1) contrast(1.28) brightness(0.98)",
    swatch: "from-zinc-200 to-zinc-900",
  },
  {
    id: "warm",
    name: "طلایی گرم",
    css: "sepia(0.18) saturate(1.22) brightness(1.05) contrast(1.05)",
    tint: "rgba(245, 158, 11, 0.12)",
    swatch: "from-amber-500 to-orange-800",
  },
  {
    id: "cool",
    name: "آبی سرد",
    css: "saturate(0.95) contrast(1.08) hue-rotate(14deg) brightness(0.97)",
    tint: "rgba(56, 189, 248, 0.14)",
    swatch: "from-sky-500 to-slate-900",
  },
  {
    id: "dreamy",
    name: "رویایی",
    css: "brightness(1.08) saturate(1.1) contrast(0.92)",
    tint: "rgba(232, 121, 249, 0.1)",
    swatch: "from-fuchsia-500 to-indigo-800",
  },
  {
    id: "contrast",
    name: "دراماتیک",
    css: "contrast(1.36) saturate(1.08) brightness(0.92)",
    swatch: "from-neutral-500 to-black",
  },
];

export interface EffectPreset {
  id: EffectId;
  name: string;
  desc: string;
  defaultIntensity?: number;
  mobileCost?: "سبک" | "متوسط";
}

export const EFFECT_PRESETS: EffectPreset[] = [
  { id: "none", name: "بدون افکت", desc: "نمایش ثابت و طبیعی", mobileCost: "سبک" },
  { id: "zoom_in", name: "زوم نرم داخل", desc: "نزدیک‌شدن تدریجی دوربین", defaultIntensity: 1, mobileCost: "سبک" },
  { id: "zoom_out", name: "زوم نرم بیرون", desc: "دورشدن تدریجی دوربین", defaultIntensity: 1, mobileCost: "سبک" },
  { id: "punch_in", name: "پانچ زوم", desc: "ضربه زوم سریع در شروع بخش", defaultIntensity: 1, mobileCost: "سبک" },
  { id: "cinematic_zoom", name: "زوم سینمایی", desc: "حرکت آرام و نرم همراه وینت ظریف", defaultIntensity: 1, mobileCost: "سبک" },
  { id: "velocity_zoom", name: "زوم ولاسیتی", desc: "جهش سرعت و زوم تهاجمی گیمینگ", defaultIntensity: 1.1, mobileCost: "سبک" },
  { id: "whip_pan", name: "ویپ‌پن سریع", desc: "چرخش افقی تند همراه رد حرکت", defaultIntensity: 1, mobileCost: "متوسط" },
  { id: "motion_blur", name: "موشن بلور", desc: "رد حرکت جهت‌دار در لحظه اکشن", defaultIntensity: 1, mobileCost: "متوسط" },
  { id: "shake", name: "لرزش دوربین", desc: "حس اکشن و شوک لحظه‌ای", defaultIntensity: 1, mobileCost: "سبک" },
  { id: "glitch", name: "گلیچ دیجیتال", desc: "خطوط و پرش تصویر مدرن", defaultIntensity: 1, mobileCost: "سبک" },
  { id: "rgb_split", name: "تفکیک رنگ RGB", desc: "هاله قرمز و آبی سینمایی", defaultIntensity: 1, mobileCost: "سبک" },
  { id: "flash", name: "فلش ضربه‌ای", desc: "نور سفید کوتاه روی کات", defaultIntensity: 1, mobileCost: "سبک" },
  { id: "light_leaks", name: "نشت نور سینمایی", desc: "پرتوهای طلایی و گرم متحرک", defaultIntensity: 1, mobileCost: "سبک" },
  { id: "smoke", name: "دود اتمسفریک", desc: "لایه دود نرم و متحرک روی تصویر", defaultIntensity: 0.9, mobileCost: "متوسط" },
  { id: "lightning", name: "رعد و برق", desc: "صاعقه و فلش الکتریکی ناگهانی", defaultIntensity: 1, mobileCost: "سبک" },
  { id: "explosion", name: "انفجار و جرقه", desc: "موج انفجار، آتش و ذرات داغ", defaultIntensity: 1, mobileCost: "متوسط" },
  { id: "particles", name: "ذرات نورانی", desc: "ذرات معلق و درخشش متحرک", defaultIntensity: 0.9, mobileCost: "متوسط" },
  { id: "cartoon_meme", name: "حالت کارتونی/میم", desc: "کادر کمیک، خطوط سرعت و لرزش طنز", defaultIntensity: 1, mobileCost: "سبک" },
  { id: "vignette", name: "سایه اطراف", desc: "تمرکز نگاه روی سوژه وسط", defaultIntensity: 1, mobileCost: "سبک" },
  { id: "letterbox", name: "کادر سینمایی", desc: "نوارهای مشکی بالا و پایین", defaultIntensity: 1, mobileCost: "سبک" },
  { id: "blur_pulse", name: "نبض فوکوس", desc: "بلور نرم لحظه‌ای در شروع", defaultIntensity: 1, mobileCost: "متوسط" },
];

export const TRANSITION_PRESETS: Array<{ id: TransitionId; name: string; defaultDuration: number }> = [
  { id: "cut", name: "کات سریع", defaultDuration: 0.15 },
  { id: "fade", name: "محو نرم", defaultDuration: 0.5 },
  { id: "zoom", name: "زوم ترنزیشن", defaultDuration: 0.4 },
  { id: "flash", name: "فلش سفید", defaultDuration: 0.3 },
  { id: "wipe_left", name: "اسلاید چپ", defaultDuration: 0.38 },
  { id: "wipe_right", name: "اسلاید راست", defaultDuration: 0.38 },
  { id: "whip_left", name: "ویپ چپ", defaultDuration: 0.26 },
  { id: "whip_right", name: "ویپ راست", defaultDuration: 0.26 },
  { id: "light_leak", name: "نشت نور", defaultDuration: 0.48 },
  { id: "glitch", name: "گلیچ", defaultDuration: 0.32 },
];

export type SfxCategory = "ترنزیشن" | "طنز" | "هیجان" | "تأکید" | "سینمایی" | "سفارشی";

export interface SfxPreset {
  id: SfxId;
  name: string;
  category: SfxCategory;
  duration: number;
}

export const SFX_PRESETS: SfxPreset[] = [
  { id: "whoosh", name: "ووش سریع", category: "ترنزیشن", duration: 0.45 },
  { id: "boom", name: "بیس بوم", category: "تأکید", duration: 0.9 },
  { id: "bass_drop", name: "بیس دراپ عمیق", category: "تأکید", duration: 1.35 },
  { id: "cinematic_impact", name: "ضربه سینمایی", category: "سینمایی", duration: 1.65 },
  { id: "dramatic_hit", name: "هیت دراماتیک", category: "سینمایی", duration: 1.1 },
  { id: "riser", name: "رایزِر (افزایش تنش)", category: "سینمایی", duration: 1.8 },
  { id: "pop", name: "پاپ / دنگ", category: "تأکید", duration: 0.25 },
  { id: "badumtss", name: "با دام تس", category: "طنز", duration: 1.1 },
  { id: "funny_boing", name: "بوینگ فنری طنز", category: "طنز", duration: 0.65 },
  { id: "record_scratch", name: "ترمز صفحه گرامافون", category: "طنز", duration: 0.55 },
  { id: "sad_trombone", name: "ترومبون غمگین (فِیل)", category: "طنز", duration: 1.6 },
  { id: "levelup", name: "لول آپ / برد", category: "هیجان", duration: 0.65 },
  { id: "glitch_sfx", name: "صدای گلیچ", category: "ترنزیشن", duration: 0.38 },
  { id: "suspense", name: "تنش و هیجان", category: "سینمایی", duration: 1.4 },
  { id: "shutter", name: "شاتر دوربین", category: "تأکید", duration: 0.2 },
  { id: "beep", name: "بوق سانسور", category: "طنز", duration: 0.45 },
  { id: "applause", name: "تشویق حضار", category: "هیجان", duration: 1.6 },
  { id: "crowd_cheer", name: "هیجان و هورای ورزشگاه", category: "هیجان", duration: 2.0 },
  { id: "typewriter", name: "کلیک تایپ", category: "ترنزیشن", duration: 0.3 },
  { id: "rewind", name: "بازگشت زمان", category: "طنز", duration: 0.55 },
];

export const ANIMATED_OVERLAY_PRESETS: Array<{
  id: import("../types/editor").AnimatedOverlayKind;
  name: string;
  desc: string;
  defaultColor: string;
  category: "محیطی" | "اکشن" | "طنز" | "راهنما";
  mobileCost: "سبک" | "متوسط";
}> = [
  { id: "arrow_pointer", name: "فلش متحرک", desc: "اشاره ضربان‌دار روی سوژه مهم", defaultColor: "#F59E0B", category: "راهنما", mobileCost: "سبک" },
  { id: "highlight_circle", name: "دایره هایلایت", desc: "کادر دایره‌ای درخشان دور نکته", defaultColor: "#F43F5E", category: "راهنما", mobileCost: "سبک" },
  { id: "highlight_box", name: "کادر هایلایت", desc: "قاب متحرک تأکید روی ناحیه", defaultColor: "#38BDF8", category: "راهنما", mobileCost: "سبک" },
  { id: "cartoon_burst", name: "انفجار کمیک", desc: "ستاره کارتونی مناسب میم و طنز", defaultColor: "#FDE047", category: "طنز", mobileCost: "سبک" },
  { id: "smoke_plume", name: "توده دود", desc: "دود نرم برای صحنه دراماتیک", defaultColor: "rgba(203,213,225,0.65)", category: "محیطی", mobileCost: "متوسط" },
  { id: "lightning_bolt", name: "صاعقه الکتریکی", desc: "خطوط برق و نور ناگهانی", defaultColor: "#22D3EE", category: "اکشن", mobileCost: "سبک" },
  { id: "explosion_burst", name: "موج انفجار", desc: "آتش، موج شوک و جرقه‌های پرتابی", defaultColor: "#F97316", category: "اکشن", mobileCost: "متوسط" },
  { id: "magic_particles", name: "ذرات نورانی", desc: "ذرات شناور و درخشان", defaultColor: "#FDE68A", category: "محیطی", mobileCost: "متوسط" },
  { id: "light_leak", name: "نور سینمایی", desc: "پرتو گرم و نرم فیلمی", defaultColor: "rgba(251,146,60,0.52)", category: "محیطی", mobileCost: "سبک" },
  { id: "speed_lines", name: "خطوط سرعت", desc: "خطوط انیمه‌ای اطراف کادر", defaultColor: "rgba(255,255,255,0.7)", category: "اکشن", mobileCost: "سبک" },
  { id: "confetti", name: "کاغذ رنگی", desc: "جشن برد و لحظه هیجان", defaultColor: "#F59E0B", category: "طنز", mobileCost: "سبک" },
  { id: "floating_hearts", name: "قلب شناور", desc: "واکنش دوستانه و مثبت", defaultColor: "#FB7185", category: "طنز", mobileCost: "سبک" },
  { id: "pulse_ring", name: "حلقه موجی", desc: "ضربه راداری روی مرکز تصویر", defaultColor: "#F59E0B", category: "اکشن", mobileCost: "سبک" },
  { id: "rec_badge", name: "نشان REC", desc: "نشانگر دوربین در حال ضبط", defaultColor: "#EF4444", category: "راهنما", mobileCost: "سبک" },
  { id: "matrix_rain", name: "باران دیجیتال", desc: "کدهای ریزان برای گیم و تک", defaultColor: "#34D399", category: "اکشن", mobileCost: "سبک" },
];

export const OVERLAY_ANIMATION_PRESETS: Array<{
  id: import("../types/editor").OverlayAnimationId;
  label: string;
}> = [
  { id: "none", label: "بدون انیمیشن" },
  { id: "pop", label: "پاپ ناگهانی" },
  { id: "bounce", label: "پرش فنری (Bounce)" },
  { id: "shake", label: "لرزش (Shake)" },
  { id: "spin", label: "چرخش (Spin)" },
  { id: "scale_zoom", label: "اسکیل و زوم" },
  { id: "slide_up", label: "ورود از پایین" },
  { id: "slide_left", label: "ورود از کنار" },
  { id: "fade", label: "محو نرم (Fade)" },
];

export interface MemePreset {
  id: Exclude<MemeId, "custom">;
  name: string;
  kind: "image" | "card" | "sticker";
  group: "image" | "fa" | "en" | "sticker";
  dir?: "rtl" | "ltr";
  imageUrl?: string;
  badgeText?: string;
  emoji?: string;
  cardBg?: string;
  cardAccent?: string;
  defaultCaption: string;
  suggestedSfx: SfxId;
}

export const MEME_PRESETS: MemePreset[] = [
  // 8 Reaction Photo Memes
  {
    id: "shocked_cat",
    name: "گربه شوکه‌شده",
    kind: "image",
    group: "image",
    imageUrl: "/src/assets/images/meme_shocked_cat_1797922628628.jpg",
    defaultCaption: "وقتی می‌فهمی...",
    suggestedSfx: "boom",
  },
  {
    id: "cool_dog",
    name: "رئیس باحال",
    kind: "image",
    group: "image",
    imageUrl: "/src/assets/images/meme_deal_with_it_1797922629680.jpg",
    defaultCaption: "حرفه‌ای یعنی این!",
    suggestedSfx: "levelup",
  },
  {
    id: "mind_blown",
    name: "مغز منفجر",
    kind: "image",
    group: "image",
    imageUrl: "/src/assets/images/meme_mind_blown_1797922630636.jpg",
    defaultCaption: "پشمام ریخت!",
    suggestedSfx: "boom",
  },
  {
    id: "popcorn_raccoon",
    name: "راکون پاپ‌کورن",
    kind: "image",
    group: "image",
    imageUrl: "/src/assets/images/meme_dramatic_popcorn_1797922630126.jpg",
    defaultCaption: "الان جذاب میشه",
    suggestedSfx: "pop",
  },
  {
    id: "side_eye_dog",
    name: "نگاه مشکوک",
    kind: "image",
    group: "image",
    imageUrl: "/src/assets/images/meme_side_eye_dog_1797924574074.jpg",
    defaultCaption: "مطمئنی داداش؟!",
    suggestedSfx: "suspense",
  },
  {
    id: "crying_laugh",
    name: "از خنده ترکید",
    kind: "image",
    group: "image",
    imageUrl: "/src/assets/images/meme_crying_laugh_1797924574527.jpg",
    defaultCaption: "مردیم از خنده!",
    suggestedSfx: "badumtss",
  },
  {
    id: "evil_genius",
    name: "مغز متفکر",
    kind: "image",
    group: "image",
    imageUrl: "/src/assets/images/meme_evil_genius_1797924575845.jpg",
    defaultCaption: "نقشه شیطانی",
    suggestedSfx: "suspense",
  },
  {
    id: "chill_chaos",
    name: "همه‌چی خوبه!",
    kind: "image",
    group: "image",
    imageUrl: "/src/assets/images/meme_chill_chaos_1797924575746.jpg",
    defaultCaption: "این کاملاً عادیه!",
    suggestedSfx: "badumtss",
  },

  // Persian Memes & Cards (FA)
  {
    id: "wait_what",
    name: "چی گفتی؟!",
    kind: "card",
    group: "fa",
    badgeText: "وات؟!",
    cardBg: "#111827",
    cardAccent: "#F59E0B",
    defaultCaption: "صبر کن ببینم...",
    suggestedSfx: "rewind",
  },
  {
    id: "che_shod",
    name: "این دیگه چی بود؟",
    kind: "card",
    group: "fa",
    badgeText: "این دیگه چی بود؟",
    cardBg: "#2E1065",
    cardAccent: "#C4B5FD",
    defaultCaption: "مغزم ارور داد",
    suggestedSfx: "glitch_sfx",
  },
  {
    id: "pashmam",
    name: "باورنکردنی",
    kind: "card",
    group: "fa",
    badgeText: "باورنکردنی!",
    cardBg: "#3B0A1A",
    cardAccent: "#FB7185",
    defaultCaption: "واقعاً همچین شد؟",
    suggestedSfx: "boom",
  },
  {
    id: "alaki",
    name: "الکی می‌گه!",
    kind: "card",
    group: "fa",
    badgeText: "الکی می‌گه!",
    cardBg: "#422006",
    cardAccent: "#FCD34D",
    defaultCaption: "باور نکنید بچه‌ها",
    suggestedSfx: "beep",
  },
  {
    id: "bacheha_in",
    name: "بچه‌ها واقعیه!",
    kind: "card",
    group: "fa",
    badgeText: "بچه‌ها این واقعیه",
    cardBg: "#083344",
    cardAccent: "#67E8F9",
    defaultCaption: "قسم می‌خورم!",
    suggestedSfx: "pop",
  },
  {
    id: "sokoot",
    name: "سکوت کامل",
    kind: "card",
    group: "fa",
    badgeText: "سکوت کامل...",
    cardBg: "#18181B",
    cardAccent: "#A1A1AA",
    defaultCaption: "بعد از اون جوک چرت",
    suggestedSfx: "badumtss",
  },
  {
    id: "bakht",
    name: "باخت تاریخی",
    kind: "card",
    group: "fa",
    badgeText: "باخت تاریخی!",
    cardBg: "#450A0A",
    cardAccent: "#FCA5A5",
    defaultCaption: "تسلیت می‌گم",
    suggestedSfx: "boom",
  },
  {
    id: "khodaya_shokr",
    name: "خدایا شکرت",
    kind: "card",
    group: "fa",
    badgeText: "خدایا شکرت!",
    cardBg: "#064E3B",
    cardAccent: "#6EE7B7",
    defaultCaption: "شانس آوردیم",
    suggestedSfx: "applause",
  },
  {
    id: "be_khoda",
    name: "به خدا قسم!",
    kind: "card",
    group: "fa",
    badgeText: "به خدا قسم!",
    cardBg: "#1E1B4B",
    cardAccent: "#A5B4FC",
    defaultCaption: "دروغ نمی‌گم",
    suggestedSfx: "shutter",
  },
  {
    id: "khalas",
    name: "خلاص شدم رفت",
    kind: "card",
    group: "fa",
    badgeText: "خلاص شدم رفت",
    cardBg: "#312E81",
    cardAccent: "#FDE047",
    defaultCaption: "تمام شد دیگه",
    suggestedSfx: "levelup",
  },
  {
    id: "to_be_continued",
    name: "ادامه دارد...",
    kind: "card",
    group: "fa",
    badgeText: "ادامه دارد ←",
    cardBg: "#3B2818",
    cardAccent: "#FDE68A",
    defaultCaption: "لحظه قبل از فاجعه",
    suggestedSfx: "suspense",
  },
  {
    id: "verified",
    name: "تأیید شده",
    kind: "card",
    group: "fa",
    badgeText: "✓ تأیید شد",
    cardBg: "#063626",
    cardAccent: "#34D399",
    defaultCaption: "۱۰۰٪ واقعی و تضمینی",
    suggestedSfx: "levelup",
  },
  {
    id: "lets_go",
    name: "برو بریم!",
    kind: "card",
    group: "fa",
    badgeText: "برو بریم!",
    cardBg: "#172554",
    cardAccent: "#60A5FA",
    defaultCaption: "شروع ماجرا",
    suggestedSfx: "whoosh",
  },
  {
    id: "oh_no",
    name: "اوه نوو",
    kind: "card",
    group: "fa",
    badgeText: "اوه نوو!",
    cardBg: "#431407",
    cardAccent: "#FB923C",
    defaultCaption: "اینجا خراب شد",
    suggestedSfx: "glitch_sfx",
  },
  {
    id: "like_sub",
    name: "لایک و دنبال",
    kind: "card",
    group: "fa",
    badgeText: "لایک + سابسکرایب",
    cardBg: "#450A0A",
    cardAccent: "#F87171",
    defaultCaption: "برای پارت بعدی حمایت کن",
    suggestedSfx: "pop",
  },

  // English Viral Memes (EN)
  {
    id: "en_emotional_damage",
    name: "EMOTIONAL DAMAGE",
    kind: "card",
    group: "en",
    dir: "ltr",
    badgeText: "EMOTIONAL DAMAGE",
    cardBg: "#450A0A",
    cardAccent: "#FBBF24",
    defaultCaption: "ضربه روحی سنگین!",
    suggestedSfx: "boom",
  },
  {
    id: "en_bruh",
    name: "BRUH...",
    kind: "card",
    group: "en",
    dir: "ltr",
    badgeText: "BRUH...",
    cardBg: "#111827",
    cardAccent: "#38BDF8",
    defaultCaption: "واقعاً جدی می‌گی؟",
    suggestedSfx: "badumtss",
  },
  {
    id: "en_wasted",
    name: "WASTED",
    kind: "card",
    group: "en",
    dir: "ltr",
    badgeText: "WASTED",
    cardBg: "#09090B",
    cardAccent: "#EF4444",
    defaultCaption: "کارش تموم شد",
    suggestedSfx: "boom",
  },
  {
    id: "en_no_cap",
    name: "NO CAP",
    kind: "card",
    group: "en",
    dir: "ltr",
    badgeText: "NO CAP",
    cardBg: "#0C4A6E",
    cardAccent: "#E0F2FE",
    defaultCaption: "بدون شوخی و اغراق",
    suggestedSfx: "pop",
  },
  {
    id: "en_skill_issue",
    name: "SKILL ISSUE",
    kind: "card",
    group: "en",
    dir: "ltr",
    badgeText: "SKILL ISSUE",
    cardBg: "#3B0764",
    cardAccent: "#E879F9",
    defaultCaption: "مقصر خودتی داداش!",
    suggestedSfx: "glitch_sfx",
  },
  {
    id: "en_sus",
    name: "THAT'S SUS",
    kind: "card",
    group: "en",
    dir: "ltr",
    badgeText: "THAT'S SUS",
    cardBg: "#7F1D1D",
    cardAccent: "#FCA5A5",
    defaultCaption: "خیلی مشکوک میزنه",
    suggestedSfx: "suspense",
  },
  {
    id: "en_gg",
    name: "GG EZ",
    kind: "card",
    group: "en",
    dir: "ltr",
    badgeText: "GG EZ",
    cardBg: "#064E3B",
    cardAccent: "#34D399",
    defaultCaption: "برد خیلی راحت بود",
    suggestedSfx: "levelup",
  },
  {
    id: "en_directed_by",
    name: "DIRECTED BY...",
    kind: "card",
    group: "en",
    dir: "ltr",
    badgeText: "DIRECTED BY...",
    cardBg: "#000000",
    cardAccent: "#F8FAFC",
    defaultCaption: "پایان دراماتیک طنز",
    suggestedSfx: "badumtss",
  },
  {
    id: "rip_card",
    name: "R.I.P",
    kind: "card",
    group: "en",
    dir: "ltr",
    badgeText: "R.I.P",
    cardBg: "#1E1B24",
    cardAccent: "#CBD5E1",
    defaultCaption: "روحش شاد",
    suggestedSfx: "badumtss",
  },

  // Expressive Stickers
  {
    id: "stk_fire",
    name: "آتشین",
    kind: "sticker",
    group: "sticker",
    emoji: "🔥",
    badgeText: "آتشین!",
    cardBg: "#431407",
    cardAccent: "#FB923C",
    defaultCaption: "چه لحظه‌ای!",
    suggestedSfx: "whoosh",
  },
  {
    id: "stk_100",
    name: "صد در صد",
    kind: "sticker",
    group: "sticker",
    emoji: "💯",
    badgeText: "۱۰۰٪",
    cardBg: "#450A0A",
    cardAccent: "#F87171",
    defaultCaption: "دقیقاً همین!",
    suggestedSfx: "pop",
  },
  {
    id: "stk_trophy",
    name: "جام قهرمانی",
    kind: "sticker",
    group: "sticker",
    emoji: "🏆",
    badgeText: "برنده!",
    cardBg: "#422006",
    cardAccent: "#FBBF24",
    defaultCaption: "سلطان چالش",
    suggestedSfx: "applause",
  },
  {
    id: "stk_skull",
    name: "مردیم از خنده",
    kind: "sticker",
    group: "sticker",
    emoji: "💀",
    badgeText: "مردم!",
    cardBg: "#18181B",
    cardAccent: "#E4E4E7",
    defaultCaption: "نمی‌تونم نفس بکشم",
    suggestedSfx: "badumtss",
  },
  {
    id: "stk_crown",
    name: "تاج سلطان",
    kind: "sticker",
    group: "sticker",
    emoji: "👑",
    badgeText: "سلطان",
    cardBg: "#3F2B04",
    cardAccent: "#FDE047",
    defaultCaption: "بهترین حرکت!",
    suggestedSfx: "levelup",
  },
  {
    id: "stk_alarm",
    name: "لحظه خطر",
    kind: "sticker",
    group: "sticker",
    emoji: "🚨",
    badgeText: "هشدار!",
    cardBg: "#450A0A",
    cardAccent: "#EF4444",
    defaultCaption: "الان خراب میشه",
    suggestedSfx: "beep",
  },
  {
    id: "stk_clown",
    name: "سوتی خفن",
    kind: "sticker",
    group: "sticker",
    emoji: "🤡",
    badgeText: "سوتی!",
    cardBg: "#3B0764",
    cardAccent: "#F472B6",
    defaultCaption: "چی کار کردی؟!",
    suggestedSfx: "badumtss",
  },
  {
    id: "stk_heart",
    name: "عشق",
    kind: "sticker",
    group: "sticker",
    emoji: "❤️",
    badgeText: "عالی",
    cardBg: "#4C0519",
    cardAccent: "#FB7185",
    defaultCaption: "مرسی از حمایت",
    suggestedSfx: "pop",
  },
  {
    id: "stk_money",
    name: "پول مفت",
    kind: "sticker",
    group: "sticker",
    emoji: "💸",
    badgeText: "مفت!",
    cardBg: "#064E3B",
    cardAccent: "#34D399",
    defaultCaption: "خرید اقتصادی",
    suggestedSfx: "shutter",
  },
  {
    id: "stk_star",
    name: "شاهکار",
    kind: "sticker",
    group: "sticker",
    emoji: "⭐",
    badgeText: "شاهکار",
    cardBg: "#172554",
    cardAccent: "#FACC15",
    defaultCaption: "امتیاز ۱۰ از ۱۰",
    suggestedSfx: "levelup",
  },
];

export const TEXT_STYLE_PRESETS: Array<{
  id: TextStyleId;
  name: string;
  sample: string;
  defaultColor: string;
  previewClass: string;
}> = [
  {
    id: "bold_pop",
    name: "پاپ درشت",
    sample: "این لحظه عالیه!",
    defaultColor: "#FBBF24",
    previewClass: "font-extrabold text-amber-400 drop-shadow-[0_2px_0_rgba(0,0,0,0.95)]",
  },
  {
    id: "neon_glow",
    name: "نئون درخشان",
    sample: "حالت نئون خفن!",
    defaultColor: "#22D3EE",
    previewClass: "font-extrabold text-cyan-300 drop-shadow-[0_0_8px_rgba(34,211,238,0.9)]",
  },
  {
    id: "comic_burst",
    name: "کامیک طنز",
    sample: "بوووم! چی شد؟",
    defaultColor: "#FDE047",
    previewClass: "font-black bg-yellow-300 text-slate-950 px-2 py-0.5 rounded -rotate-1 border-2 border-black",
  },
  {
    id: "breaking_news",
    name: "خبر فوری",
    sample: "خبر فوری امروز!",
    defaultColor: "#EF4444",
    previewClass: "font-extrabold bg-red-600 text-white px-2 py-0.5 rounded-sm border-r-4 border-amber-300",
  },
  {
    id: "handwritten_tag",
    name: "برچسب یادداشت",
    sample: "نکته مهم ویدیو",
    defaultColor: "#FEF3C7",
    previewClass: "font-bold bg-amber-100 text-slate-900 px-2 py-0.5 rounded-md shadow",
  },
  {
    id: "subtitle",
    name: "زیرنویس خوانا",
    sample: "متن زیرنویس ویدیو",
    defaultColor: "#F8FAFC",
    previewClass: "font-semibold bg-black/75 text-slate-50 px-2 py-0.5 rounded",
  },
  {
    id: "lower_third",
    name: "تیتر پایینی",
    sample: "معرفی موضوع اصلی",
    defaultColor: "#F59E0B",
    previewClass: "font-bold bg-slate-900 text-white px-2 py-0.5 rounded-sm border-r-2 border-amber-400",
  },
  {
    id: "meme_top",
    name: "تیتر میم بالا",
    sample: "وقتی سعی می‌کنی...",
    defaultColor: "#FFFFFF",
    previewClass: "font-extrabold bg-white text-slate-950 px-2 py-0.5 rounded",
  },
  {
    id: "cinematic_title",
    name: "عنوان سینمایی",
    sample: "داستان شروع شد",
    defaultColor: "#F8FAFC",
    previewClass: "font-semibold text-white border-b-2 border-amber-400 pb-0.5 tracking-wide",
  },
  {
    id: "callout",
    name: "یادداشت برجسته",
    sample: "به اینجا دقت کن",
    defaultColor: "#F59E0B",
    previewClass: "font-bold bg-amber-500 text-slate-950 px-2.5 py-0.5 rounded-full",
  },
];

export const TEXT_COLOR_SWATCHES: Array<{ label: string; hex: string }> = [
  { label: "طلایی", hex: "#FBBF24" },
  { label: "سفید", hex: "#F8FAFC" },
  { label: "قرمز", hex: "#EF4444" },
  { label: "آبی نئون", hex: "#22D3EE" },
  { label: "سبز", hex: "#34D399" },
  { label: "صورتی", hex: "#F472B6" },
  { label: "نارنجی", hex: "#FB923C" },
  { label: "بنفش", hex: "#C084FC" },
];

export const TEXT_TEMPLATES: Array<{ label: string; text: string; style: TextStyleId }> = [
  { label: "واکنش آخر!", text: "تا آخرش ببین!", style: "bold_pop" },
  { label: "گل تاریخی", text: "این دیگه شاهکار بود!", style: "neon_glow" },
  { label: "پارت ۲؟", text: "لایک کن برای پارت بعدی", style: "callout" },
  { label: "لحظه سوتی", text: "اینجا همه‌چی خراب شد", style: "comic_burst" },
  { label: "خبر فوری", text: "فوری: نتیجه غیرمنتظره!", style: "breaking_news" },
  { label: "WAIT FOR IT", text: "WAIT FOR IT...", style: "bold_pop" },
  { label: "UNBELIEVABLE", text: "UNBELIEVABLE!", style: "neon_glow" },
  { label: "Plot Twist", text: "PLOT TWIST!", style: "cinematic_title" },
];

export const AI_QUICK_COMMANDS: Array<{ label: string; prompt: string }> = [
  {
    label: "چالش یوتیوب / شیاطین سرخ",
    prompt:
      "ویدیو را مثل یک تدوینگر حرفه‌ای یوتیوب برای کانال چالش و سرگرمی فوتبالی (سبک هیجانی نجات منچستر یونایتد / شیاطین سرخ) ادیت بزن: شروعی پرانرژی با کات سریع، پانچ زوم و فلش در لحظات کلیدی، فیلتر سینمایی دراماتیک، ترنزیشن ووش و گلیچ، افکت‌های صوتی بوم، تشویق حضار، ووش و با دام تس، میم‌های واکنشی بامزه و زیرنویس‌های فارسی درشت و خوانا در سبک یوتیوب چالشی بگذار.",
  },
  {
    label: "ادیت وایرال ریلز",
    prompt:
      "کل ویدیو را مثل یک ادیتور حرفه‌ای ریلز و تیک‌تاک ادیت بزن: کات‌های سریع و ریتمیک بساز، زوم پانچ و ترنزیشن ووش/فلش بگذار، رنگ‌ها را پررنگ و جذاب کن، دو سه میم باحال و افکت صوتی بوم و پاپ اضافه کن و زیرنویس جذاب فارسی بگذار.",
  },
  {
    label: "حذف وسط ویدیو (ثانیه ۸ تا ۱۳)",
    prompt:
      "بخش بین ثانیه ۸ تا ۱۳ را کامل حذف کن و قبل و بعد آن را نگه دار، روی کات اتصالشان ترنزیشن زوم و افکت صوتی ووش بگذار.",
  },
  {
    label: "طنز و پر از میم",
    prompt:
      "ویدیو را با سبک فان و طنز ادیت کن: میم‌های گربه شوکه‌شده، مغز منفجر و ادامه دارد اضافه کن، افکت‌های صوتی با دام تس، بازگشت زمان و بوم بگذار و تیترهای خنده‌دار فارسی بزن.",
  },
  {
    label: "سینمایی و دراماتیک",
    prompt:
      "حال‌وهوای ویدیو را کاملاً سینمایی کن: فیلتر سینمایی و کادر مشکی لترباکس بگذار، سرعت بخش‌های مهم را اسلوموشن کن، ترنزیشن محو نرم و افکت صوتی تنش و بوم اضافه کن و یک عنوان سینمایی شیک در شروع بگذار.",
  },
  {
    label: "فقط ۱۰ ثانیه جذاب اول و آخر",
    prompt:
      "فقط ۶ ثانیه اول و ۶ ثانیه آخر ویدیو را نگه دار و بخش میانی را حذف کن. بین دو بخش یک ترنزیشن فلش سفید و افکت صوتی ووش بگذار.",
  },
];

export function createInitialDemoState(duration: number): EditorState {
  const d = Math.max(12, duration);
  const q1 = Number((d * 0.25).toFixed(2));
  const q2 = Number((d * 0.5).toFixed(2));
  const q3 = Number((d * 0.75).toFixed(2));

  return {
    segments: [
      {
        id: "seg-1",
        start: 0,
        end: q1,
        keep: true,
        label: "گل اول و شروع هیجانی",
        category: "goal",
        camMode: "pip",
        speed: 1,
        filter: "vibrant",
        effect: "punch_in",
        transition: "cut",
        zoomLevel: 1.06,
      },
      {
        id: "seg-2",
        start: q1,
        end: q2,
        keep: true,
        label: "بررسی کوتاه ترکیب تیم",
        category: "lineup",
        camMode: "gameplay_full",
        speed: 1,
        filter: "cinematic",
        effect: "zoom_in",
        transition: "zoom",
        zoomLevel: 1.04,
      },
      {
        id: "seg-3",
        start: q2,
        end: q3,
        keep: true,
        label: "جدول لیگ و رقابت قهرمانی",
        category: "table",
        camMode: "gameplay_full",
        speed: 1,
        filter: "warm",
        effect: "vignette",
        transition: "flash",
        zoomLevel: 1.02,
      },
      {
        id: "seg-4",
        start: q3,
        end: Number(d.toFixed(2)),
        keep: true,
        label: "گل کامبک دقیقه ۹۰",
        category: "goal",
        camMode: "pip_zoom",
        speed: 1,
        speedRamp: createSpeedRampFromPreset("hero_slow", "smooth"),
        filter: "cinematic",
        effect: "zoom_in",
        transition: "wipe_left",
        zoomLevel: 1.1,
      },
    ],
    sfxEvents: [
      {
        id: "sfx-1",
        time: 0.4,
        sfxId: "boom",
        volume: 0.75,
        label: "شروع هیجانی",
      },
      {
        id: "sfx-2",
        time: q1,
        sfxId: "whoosh",
        volume: 0.7,
        label: "ووش ورود",
      },
      {
        id: "sfx-3",
        time: q3,
        sfxId: "applause",
        volume: 0.7,
        label: "تشویق گل",
      },
    ],
    memeEvents: [
      {
        id: "meme-1",
        start: Number((q3 + 0.5).toFixed(2)),
        end: Number(Math.min(d - 0.5, q3 + 3.2).toFixed(2)),
        memeId: "shocked_cat",
        caption: "کامبک تاریخی!",
        x: 0.22,
        y: 0.28,
        scale: 0.85,
        animation: "pop",
      },
    ],
    textOverlays: [
      {
        id: "txt-1",
        start: 0.5,
        end: Number(Math.min(q1 - 0.5, 4).toFixed(2)),
        text: "چالش نجات منچستر یونایتد",
        style: "bold_pop",
        x: 0.5,
        y: 0.82,
        scale: 1,
      },
    ],
  };
}

export function createInitialStateForMode(
  duration: number,
  mode: ChannelModeId
): EditorState {
  if (mode === "football") return createInitialDemoState(duration);

  const d = Math.max(12, duration);
  const q1 = Number((d * 0.25).toFixed(2));
  const q2 = Number((d * 0.5).toFixed(2));
  const q3 = Number((d * 0.75).toFixed(2));

  const presets: Record<
    Exclude<ChannelModeId, "football">,
    {
      labels: [string, string, string, string];
      cats: ["rules" | "countdown" | "intro" | "buy" | "dialogue", "climax" | "fail" | "laugh", "fail" | "laugh" | "climax", "laugh" | "climax"];
      titleText: string;
      memeId: Exclude<MemeId, "custom">;
      memeCaption: string;
      sfxLast: SfxId;
      rampIdx: number;
      rampPreset: "hero_slow" | "montage" | "bullet_time" | "flash_in";
    }
  > = {
    boardgame: {
      labels: ["شروع بازی و چیدن مهره‌ها", "کل‌کل و بلوف سنگین", "خیانت غیرمنتظره!", "نوبت آخر و اعلام برنده"],
      cats: ["rules", "climax", "fail", "laugh"],
      titleText: "چالش بازی رومیزی",
      memeId: "popcorn_raccoon",
      memeCaption: "الان جذاب میشه",
      sfxLast: "badumtss",
      rampIdx: 2,
      rampPreset: "hero_slow",
    },
    eating: {
      labels: ["معرفی و شمارش معکوس", "شروع پرسرعت مسابقه", "گیر کردن و واکنش خنده‌دار", "پایان و اعلام برنده"],
      cats: ["countdown", "climax", "fail", "climax"],
      titleText: "کی سریع‌تر می‌خوره؟",
      memeId: "mind_blown",
      memeCaption: "چه سرعتی!",
      sfxLast: "applause",
      rampIdx: 1,
      rampPreset: "montage",
    },
    jokes: {
      labels: ["شروع جوک‌های چرت", "سکوت معذب‌کننده!", "ترکیدن از خنده", "نتیجه چالش نخندیدن"],
      cats: ["intro", "fail", "laugh", "laugh"],
      titleText: "چالش نخندیدن!",
      memeId: "wait_what",
      memeCaption: "این دیگه چی بود؟",
      sfxLast: "badumtss",
      rampIdx: 1,
      rampPreset: "bullet_time",
    },
    shopping: {
      labels: ["اعلام بودجه و قوانین", "گشت‌وگذار سریع در مغازه", "مقایسه فاکتورها", "بهترین خرید با کمترین پول"],
      cats: ["buy", "climax", "fail", "climax"],
      titleText: "چالش خرید اقتصادی",
      memeId: "cool_dog",
      memeCaption: "معامله حرفه‌ای!",
      sfxLast: "levelup",
      rampIdx: 1,
      rampPreset: "flash_in",
    },
    dubbing: {
      labels: ["معرفی فیلم کوتاه", "دیالوگ طنز اول", "اوج صداگذاری دراماتیک", "پشت‌صحنه و خنده‌ها"],
      cats: ["dialogue", "laugh", "climax", "laugh"],
      titleText: "دوبله خنده‌دار فیلم کوتاه",
      memeId: "shocked_cat",
      memeCaption: "صداش فوق‌العاده شد!",
      sfxLast: "boom",
      rampIdx: 2,
      rampPreset: "hero_slow",
    },
  };

  const p = presets[mode];
  return {
    segments: [
      {
        id: "seg-1",
        start: 0,
        end: q1,
        keep: true,
        label: p.labels[0],
        category: p.cats[0],
        camMode: mode === "dubbing" ? "gameplay_full" : "facecam_full",
        speed: 1,
        filter: "vibrant",
        effect: "punch_in",
        transition: "cut",
        zoomLevel: 1.04,
      },
      {
        id: "seg-2",
        start: q1,
        end: q2,
        keep: true,
        label: p.labels[1],
        category: p.cats[1],
        camMode: "pip",
        speed: 1,
        speedRamp: p.rampIdx === 1 ? createSpeedRampFromPreset(p.rampPreset, "smooth") : undefined,
        filter: mode === "jokes" ? "noir" : "cinematic",
        effect: "zoom_in",
        transition: "zoom",
        zoomLevel: 1.05,
      },
      {
        id: "seg-3",
        start: q2,
        end: q3,
        keep: true,
        label: p.labels[2],
        category: p.cats[2],
        camMode: "pip_zoom",
        speed: 1,
        speedRamp: p.rampIdx === 2 ? createSpeedRampFromPreset(p.rampPreset, "smooth") : undefined,
        filter: "warm",
        effect: "shake",
        transition: "flash",
        zoomLevel: 1.08,
      },
      {
        id: "seg-4",
        start: q3,
        end: Number(d.toFixed(2)),
        keep: true,
        label: p.labels[3],
        category: p.cats[3],
        camMode: "pip_zoom",
        speed: 1,
        filter: "cinematic",
        effect: "zoom_in",
        transition: "wipe_left",
        zoomLevel: 1.06,
      },
    ],
    sfxEvents: [
      { id: "sfx-1", time: 0.3, sfxId: "whoosh", volume: 0.72, label: "شروع" },
      { id: "sfx-2", time: q2, sfxId: p.sfxLast, volume: 0.75, label: "تأکید طنز" },
    ],
    memeEvents: [
      {
        id: "meme-1",
        start: Number((q2 + 0.6).toFixed(2)),
        end: Number(Math.min(d - 0.5, q2 + 3.2).toFixed(2)),
        memeId: p.memeId,
        caption: p.memeCaption,
        x: 0.24,
        y: 0.3,
        scale: 0.85,
        animation: "pop",
      },
    ],
    textOverlays: [
      {
        id: "txt-1",
        start: 0.5,
        end: Number(Math.min(q1 - 0.5, 4).toFixed(2)),
        text: p.titleText,
        style: "bold_pop",
        x: 0.5,
        y: 0.82,
        scale: 1,
      },
    ],
  };
}
