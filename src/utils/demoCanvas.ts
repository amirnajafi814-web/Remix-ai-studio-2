import type { ChannelModeId } from "../types/editor";

// Scenic alpine forest & mountain demo reel used when no user video is loaded.
// Renders cleanly in both horizontal (16:9) and vertical (9:16) frames without
// forcing a football/YouTube channel aesthetic or cartoon facecam overlay.

export const DEMO_DURATION = 60;

export interface DemoBackdropScene {
  id: string;
  label: string;
  src: string;
}

export const DEMO_BACKDROP_SCENES: DemoBackdropScene[] = [
  { id: "alpine_nature", label: "کوهستان و جنگل سپیده‌دم", src: "/assets/nature-backdrop.jpg" },
  { id: "minimal_office", label: "میز کار مینیمال روشن", src: "/src/assets/images/bg_minimal_office_1798460226083.jpg" },
  { id: "podcast_desk", label: "استودیو پادکست گرم", src: "/src/assets/images/bg_podcast_desk_1798460225424.jpg" },
  { id: "cyber_city", label: "شهر مدرن شبانه", src: "/src/assets/images/bg_cyber_city_1798460226900.jpg" },
  { id: "gaming_studio", label: "استودیو تولید محتوا", src: "/src/assets/images/bg_gaming_studio_1798460225475.jpg" },
];

const BACKDROP_SESSION_KEY = "tadvingar_demo_backdrop_idx_v1";

function pickInitialBackdropIndex(): number {
  if (typeof window === "undefined") return 0;
  try {
    const raw = window.localStorage.getItem(BACKDROP_SESSION_KEY);
    const prevIdx = raw !== null ? Number(raw) : -1;
    const nextIdx = Number.isFinite(prevIdx)
      ? (Math.max(0, Math.floor(prevIdx)) + 1) % DEMO_BACKDROP_SCENES.length
      : Math.floor(Math.random() * DEMO_BACKDROP_SCENES.length);
    window.localStorage.setItem(BACKDROP_SESSION_KEY, String(nextIdx));
    return nextIdx;
  } catch {
    return 0;
  }
}

let _currentBackdropIdx = pickInitialBackdropIndex();
let _natureImg: HTMLImageElement | null = null;
let _natureImgLoaded = false;
let _natureImgFailed = false;
let _loadedSrc = "";
const _natureReadyListeners = new Set<() => void>();

export function getCurrentDemoBackdropMeta(): DemoBackdropScene {
  return DEMO_BACKDROP_SCENES[_currentBackdropIdx % DEMO_BACKDROP_SCENES.length];
}

export function rotateDemoBackdrop(): DemoBackdropScene {
  _currentBackdropIdx = (_currentBackdropIdx + 1) % DEMO_BACKDROP_SCENES.length;
  try {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(BACKDROP_SESSION_KEY, String(_currentBackdropIdx));
    }
  } catch {
    // ignore storage errors
  }
  _natureImg = null;
  _natureImgLoaded = false;
  _natureImgFailed = false;
  _loadedSrc = "";
  getNatureBackdropImage();
  return getCurrentDemoBackdropMeta();
}

export function subscribeNatureBackdropReady(listener: () => void): () => void {
  if (_natureImgLoaded) {
    listener();
  }
  _natureReadyListeners.add(listener);
  getNatureBackdropImage();
  return () => {
    _natureReadyListeners.delete(listener);
  };
}

function notifyBackdropListeners(): void {
  for (const cb of _natureReadyListeners) {
    try {
      cb();
    } catch {
      // ignore listener error
    }
  }
}

function getNatureBackdropImage(): HTMLImageElement | null {
  if (typeof Image === "undefined") return null;
  const active = getCurrentDemoBackdropMeta();
  if (_natureImg && _loadedSrc === active.src) {
    return _natureImgLoaded && _natureImg.naturalWidth > 0 ? _natureImg : null;
  }
  if (_natureImgFailed && _loadedSrc === active.src) return null;

  _loadedSrc = active.src;
  _natureImgLoaded = false;
  _natureImgFailed = false;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.decoding = "async";
  img.onload = () => {
    if (_loadedSrc !== active.src) return;
    _natureImgLoaded = true;
    notifyBackdropListeners();
  };
  img.onerror = () => {
    if (_loadedSrc !== active.src) return;
    // Gracefully fall back to bundled alpine backdrop if a secondary image fails offline
    if (active.src !== DEMO_BACKDROP_SCENES[0].src) {
      _currentBackdropIdx = 0;
      _natureImg = null;
      _loadedSrc = "";
      getNatureBackdropImage();
      return;
    }
    _natureImgFailed = true;
  };
  img.src = active.src;
  _natureImg = img;
  return _natureImgLoaded && _natureImg.naturalWidth > 0 ? _natureImg : null;
}

function drawImageCoverWithDrift(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  width: number,
  height: number,
  time: number
) {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  if (iw <= 0 || ih <= 0) return;

  // Gentle breathing Ken Burns zoom & horizontal pan so the demo feels alive
  const scaleBoost = 1.04 + Math.sin(time * 0.22) * 0.025;
  const baseScale = Math.max(width / iw, height / ih) * scaleBoost;
  const dw = iw * baseScale;
  const dh = ih * baseScale;
  const maxPanX = Math.max(0, (dw - width) * 0.4);
  const panX = Math.sin(time * 0.14) * maxPanX;
  const dx = (width - dw) / 2 + panX;
  const dy = (height - dh) / 2;

  ctx.drawImage(img, dx, dy, dw, dh);
}

/**
 * Pure Canvas 2D fallback of a misty pine forest & snow-dusted mountain sunrise.
 * Ensures instant offline / first-frame rendering before the photo finishes loading.
 */
function drawProceduralNatureScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number
) {
  const drift = Math.sin(time * 0.2) * (width * 0.015);

  // Warm golden-hour alpine sky
  const sky = ctx.createLinearGradient(0, 0, 0, height * 0.68);
  sky.addColorStop(0, "#1E2D3B");
  sky.addColorStop(0.32, "#4B5C66");
  sky.addColorStop(0.65, "#C98D5B");
  sky.addColorStop(1, "#F5D099");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  // Soft glowing sunrise disk behind central peaks
  const sunX = width * 0.5 + drift * 0.3;
  const sunY = height * 0.42;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, width * 0.01, sunX, sunY, Math.max(width, height) * 0.42);
  sunGlow.addColorStop(0, "rgba(255, 240, 200, 0.92)");
  sunGlow.addColorStop(0.28, "rgba(245, 178, 92, 0.38)");
  sunGlow.addColorStop(1, "rgba(245, 178, 92, 0)");
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, width, height);

  // Distant mountain range
  const drawRidge = (
    points: Array<[number, number]>,
    fill: string,
    offsetX: number
  ) => {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(-40, height);
    for (const [px, py] of points) {
      ctx.lineTo(width * px + offsetX, height * py);
    }
    ctx.lineTo(width + 40, height);
    ctx.closePath();
    ctx.fill();
  };

  drawRidge(
    [
      [0, 0.56], [0.14, 0.44], [0.28, 0.49], [0.43, 0.33],
      [0.54, 0.41], [0.66, 0.31], [0.81, 0.45], [0.92, 0.39], [1, 0.52],
    ],
    "#3B4954",
    drift * 0.35
  );

  // Mist band
  const mist = ctx.createLinearGradient(0, height * 0.46, 0, height * 0.72);
  mist.addColorStop(0, "rgba(250, 232, 204, 0)");
  mist.addColorStop(0.5, "rgba(242, 224, 198, 0.28)");
  mist.addColorStop(1, "rgba(242, 224, 198, 0)");
  ctx.fillStyle = mist;
  ctx.fillRect(0, height * 0.45, width, height * 0.3);

  // Midground forested hills
  drawRidge(
    [
      [0, 0.64], [0.18, 0.54], [0.36, 0.62], [0.55, 0.56],
      [0.74, 0.63], [0.9, 0.55], [1, 0.61],
    ],
    "#1E352B",
    drift * 0.65
  );

  // Calm reflective lake basin
  const lakeGrad = ctx.createLinearGradient(0, height * 0.65, 0, height);
  lakeGrad.addColorStop(0, "#35555B");
  lakeGrad.addColorStop(0.45, "#1E3A3C");
  lakeGrad.addColorStop(1, "#0F201E");
  ctx.fillStyle = lakeGrad;
  ctx.fillRect(0, height * 0.65, width, height * 0.35);

  // Subtle lake shimmer
  ctx.save();
  ctx.fillStyle = "rgba(253, 224, 165, 0.14)";
  for (let i = 0; i < 6; i++) {
    const ry = height * (0.68 + i * 0.042);
    const rw = width * (0.28 - i * 0.03) + Math.sin(time * 1.4 + i) * 14;
    ctx.beginPath();
    ctx.roundRect(width / 2 - rw / 2, ry, Math.max(20, rw), 2.5, 2);
    ctx.fill();
  }
  ctx.restore();

  // Foreground evergreen pine silhouettes framing left & right edges
  ctx.fillStyle = "#0B1914";
  const drawPine = (cx: number, baseY: number, treeH: number, treeW: number) => {
    for (let layer = 0; layer < 4; layer++) {
      const ly = baseY - layer * (treeH * 0.22);
      const lw = treeW * (1 - layer * 0.18);
      ctx.beginPath();
      ctx.moveTo(cx, ly - treeH * 0.38);
      ctx.lineTo(cx - lw / 2, ly);
      ctx.lineTo(cx + lw / 2, ly);
      ctx.closePath();
      ctx.fill();
    }
  };
  const unit = Math.min(width, height);
  drawPine(width * 0.06, height * 0.99, unit * 0.52, unit * 0.24);
  drawPine(width * 0.14, height * 1.02, unit * 0.38, unit * 0.18);
  drawPine(width * 0.93, height * 0.98, unit * 0.55, unit * 0.25);
  drawPine(width * 0.85, height * 1.02, unit * 0.36, unit * 0.17);
}

function drawNatureBackdropWithOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  headline?: string,
  subtitle?: string,
  accent = "#F59E0B"
) {
  const img = getNatureBackdropImage();
  if (img) {
    drawImageCoverWithDrift(ctx, img, width, height, time);
  } else {
    drawProceduralNatureScene(ctx, width, height, time);
  }

  // Gentle vignette so subtitles/overlays remain legible on top of bright sky/peaks
  const vignette = ctx.createRadialGradient(
    width / 2,
    height * 0.48,
    Math.min(width, height) * 0.22,
    width / 2,
    height * 0.5,
    Math.max(width, height) * 0.72
  );
  vignette.addColorStop(0, "rgba(10, 8, 7, 0.04)");
  vignette.addColorStop(1, "rgba(8, 6, 5, 0.48)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // Bottom warm dark scrim for clean subtitle legibility without cluttering the peaks or center Play button
  const bottomScrim = ctx.createLinearGradient(0, height * 0.58, 0, height);
  bottomScrim.addColorStop(0, "rgba(8, 6, 5, 0)");
  bottomScrim.addColorStop(0.48, "rgba(8, 6, 5, 0.36)");
  bottomScrim.addColorStop(1, "rgba(8, 6, 5, 0.78)");
  ctx.fillStyle = bottomScrim;
  ctx.fillRect(0, height * 0.58, width, height * 0.42);

  if (headline) {
    const isPortrait = height > width;
    const minSide = Math.min(width, height);
    const titleSize = Math.max(14, Math.round(minSide * (isPortrait ? 0.058 : 0.052)));
    const subSize = Math.max(11, Math.round(minSide * (isPortrait ? 0.032 : 0.026)));
    const titleY = isPortrait ? height * 0.79 : height * 0.78;
    const subY = isPortrait ? height * 0.845 : height * 0.86;

    ctx.save();
    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#FBF4ED";
    ctx.font = `800 ${titleSize}px "Vazirmatn", sans-serif`;
    ctx.shadowColor = "rgba(0,0,0,0.85)";
    ctx.shadowBlur = 16;
    ctx.fillText(headline, width / 2, titleY);
    if (subtitle) {
      ctx.fillStyle = accent;
      ctx.font = `600 ${subSize}px "Vazirmatn", sans-serif`;
      ctx.shadowBlur = 12;
      ctx.fillText(subtitle, width / 2, subY);
    }
    ctx.restore();
  }
}

export function drawDemoSourceFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  channelMode: ChannelModeId = "general"
) {
  const t = ((time % DEMO_DURATION) + DEMO_DURATION) % DEMO_DURATION;
  const sceneIndex = Math.floor(t / 15);
  const localT = t - sceneIndex * 15;

  // Scenic nature backdrop for general/everyday/vlog videos (no football, no shouty hype)
  if (channelMode === "general" || channelMode === "vlog") {
    const captions =
      channelMode === "general"
        ? [
            "فضای آماده برای ویدیوی تو",
            "مناسب ویدیوی عمودی و افقی",
            "سریع، ساده و بدون نیاز به کانال",
            "ویدیوت رو آپلود کن و شروع کن",
          ]
        : [
            "شروع یک روز آرام در طبیعت",
            "ثبت لحظات ناب سفر",
            "نمای نزدیک از کوهستان و جنگل",
            "جمع‌بندی صمیمی روز",
          ];
    drawNatureBackdropWithOverlay(
      ctx,
      width,
      height,
      t,
      captions[sceneIndex % 4],
      "پیش‌نمایش نمونه — برای شروع روی «آپلود» بزن",
      "#FDE68A"
    );
    return;
  }

  if (channelMode !== "football") {
    drawChannelModeDemoScene(ctx, width, height, t, sceneIndex, localT, channelMode);
    return;
  }

  // Football pitch / menu backdrop when the user explicitly selects the football style
  const grad = ctx.createLinearGradient(0, 0, width, height);
  if (sceneIndex === 1) {
    grad.addColorStop(0, "#0F172A");
    grad.addColorStop(0.5, "#1E293B");
    grad.addColorStop(1, "#3F1219");
  } else if (sceneIndex === 2) {
    grad.addColorStop(0, "#180A14");
    grad.addColorStop(0.5, "#2A1220");
    grad.addColorStop(1, "#111827");
  } else {
    grad.addColorStop(0, "#0B3A26");
    grad.addColorStop(0.5, "#125437");
    grad.addColorStop(1, "#092D1E");
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  if (sceneIndex === 0 || sceneIndex === 3) {
    const stripeCount = 10;
    const sw = width / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      if (i % 2 === 0) {
        ctx.fillStyle = "rgba(255,255,255,0.035)";
        ctx.fillRect(i * sw, 0, sw, height);
      }
    }
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = Math.max(2, width * 0.0025);
    ctx.strokeRect(width * 0.06, height * 0.14, width * 0.88, height * 0.74);
    ctx.beginPath();
    ctx.moveTo(width / 2, height * 0.14);
    ctx.lineTo(width / 2, height * 0.88);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(width / 2, height * 0.51, Math.min(width, height) * 0.14, 0, Math.PI * 2);
    ctx.stroke();

    const bp = (localT % 5) / 5;
    const bx = width * (0.18 + bp * 0.68);
    const by = height * (0.56 - Math.sin(bp * Math.PI) * 0.22);
    ctx.fillStyle = "#F8FAFC";
    ctx.beginPath();
    ctx.arc(bx, by, Math.min(width, height) * 0.022, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#0F172A";
    ctx.lineWidth = 2;
    ctx.stroke();

    const sbW = Math.round(width * 0.28);
    const sbH = Math.round(height * 0.078);
    ctx.fillStyle = "rgba(9, 11, 16, 0.88)";
    ctx.beginPath();
    ctx.roundRect(width * 0.03, height * 0.04, sbW, sbH, 8);
    ctx.fill();
    ctx.fillStyle = "#DC2626";
    ctx.fillRect(width * 0.03, height * 0.04, 8, sbH);
    ctx.direction = "ltr";
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#F8FAFC";
    ctx.font = `700 ${Math.round(sbH * 0.44)}px "JetBrains Mono", monospace`;
    ctx.fillText(sceneIndex === 3 ? "MUN 3 - 2 RIV" : "MUN 2 - 1 RIV", width * 0.055, height * 0.04 + sbH / 2);

    ctx.save();
    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.fillStyle = sceneIndex === 3 ? "#FBBF24" : "#F8FAFC";
    ctx.font = `800 ${Math.round(Math.min(width, height) * 0.072)}px "Vazirmatn", sans-serif`;
    ctx.shadowColor = "rgba(0,0,0,0.65)";
    ctx.shadowBlur = 16;
    ctx.fillText(
      sceneIndex === 3 ? "گل دقیقه ۹۰ و کامبک!" : "صحنه گل و هیجان بازی",
      width / 2,
      height * 0.48
    );
    ctx.shadowColor = "transparent";
    ctx.fillStyle = "rgba(241,245,249,0.85)";
    ctx.font = `500 ${Math.round(Math.min(width, height) * 0.032)}px "Vazirmatn", sans-serif`;
    ctx.fillText(
      "فیلم نمونه بازی فوتبال — ویدیوی اصلی خود را آپلود کنید",
      width / 2,
      height * 0.58
    );
    ctx.restore();
  } else if (sceneIndex === 1) {
    ctx.save();
    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.fillStyle = "#F8FAFC";
    ctx.font = `800 ${Math.round(Math.min(width, height) * 0.058)}px "Vazirmatn", sans-serif`;
    ctx.fillText("ترکیب تیم — شیاطین سرخ (4-2-3-1)", width / 2, height * 0.16);
    ctx.restore();

    const dots = [
      [0.5, 0.78], [0.26, 0.62], [0.42, 0.65], [0.58, 0.65], [0.74, 0.62],
      [0.4, 0.49], [0.6, 0.49], [0.28, 0.36], [0.5, 0.38], [0.72, 0.36], [0.5, 0.25],
    ];
    dots.forEach(([px, py], i) => {
      const x = width * px;
      const y = height * py + Math.sin(t * 2 + i) * 3;
      ctx.fillStyle = i === 0 ? "#F59E0B" : "#DC2626";
      ctx.beginPath();
      ctx.arc(x, y, Math.min(width, height) * 0.032, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 2;
      ctx.stroke();
    });
  } else {
    ctx.save();
    ctx.direction = "rtl";
    ctx.textAlign = "center";
    ctx.fillStyle = "#FBBF24";
    ctx.font = `800 ${Math.round(Math.min(width, height) * 0.058)}px "Vazirmatn", sans-serif`;
    ctx.fillText("جدول لیگ — نبرد برای قهرمانی", width / 2, height * 0.17);

    const rows = [
      { rank: "۱", team: "منچستر یونایتد", pts: "64" },
      { rank: "۲", team: "تیم رقیب اول", pts: "62" },
      { rank: "۳", team: "تیم رقیب دوم", pts: "59" },
      { rank: "۴", team: "تیم رقیب سوم", pts: "55" },
    ];
    rows.forEach((r, idx) => {
      const y = height * (0.31 + idx * 0.125);
      const rw = width * 0.62;
      const rx = (width - rw) / 2;
      ctx.fillStyle = idx === 0 ? "rgba(220,38,38,0.45)" : "rgba(255,255,255,0.08)";
      ctx.beginPath();
      ctx.roundRect(rx, y, rw, height * 0.095, 10);
      ctx.fill();
      ctx.fillStyle = "#F8FAFC";
      ctx.textAlign = "right";
      ctx.font = `700 ${Math.round(Math.min(width, height) * 0.036)}px "Vazirmatn", sans-serif`;
      ctx.fillText(`${r.rank}.  ${r.team}`, rx + rw - 24, y + height * 0.048);
      ctx.textAlign = "left";
      ctx.font = `700 ${Math.round(Math.min(width, height) * 0.036)}px "JetBrains Mono", monospace`;
      ctx.fillText(`${r.pts} pts`, rx + 24, y + height * 0.048);
    });
    ctx.restore();
  }
}

function drawChannelModeDemoScene(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  t: number,
  sceneIndex: number,
  localT: number,
  mode: Exclude<ChannelModeId, "football" | "general" | "vlog">
) {
  const palettes: Record<Exclude<ChannelModeId, "football" | "general" | "vlog">, [string, string, string, string]> = {
    boardgame: ["#0C192C", "#162A44", "#09131F", "#38BDF8"],
    eating: ["#2A0F14", "#4A1822", "#14080B", "#FB7185"],
    jokes: ["#1C1333", "#2E1E4F", "#0E0A19", "#A78BFA"],
    comedy: ["#2B2105", "#47370A", "#140F03", "#FACC15"],
    shopping: ["#07241D", "#0E3D31", "#051410", "#34D399"],
    dubbing: ["#2A1024", "#3D1734", "#120810", "#F472B6"],
    reaction: ["#082329", "#0E3B46", "#051418", "#22D3EE"],
    podcast: ["#141530", "#222454", "#0A0B1A", "#818CF8"],
    tech: ["#0A192F", "#122B4E", "#060F1C", "#38BDF8"],
    horror: ["#1C0A0A", "#331111", "#0A0404", "#EF4444"],
    cooking: ["#2A1508", "#47240E", "#140A04", "#FB923C"],
  };

  const titles: Record<Exclude<ChannelModeId, "football" | "general" | "vlog">, string[]> = {
    boardgame: ["شروع بازی و چیدن مهره‌ها", "کل‌کل و بلوف سنگین!", "نوبت سرنوشت‌ساز", "برد باورنکردنی!"],
    eating: ["شمارش معکوس ۳، ۲، ۱!", "رقابت پرسرعت خوردن", "لحظه سوتی و جا موندن!", "اعلام برنده چالش"],
    jokes: ["شروع جوک‌های چرت!", "سکوت معذب‌کننده...", "انفجار خنده!", "نتیجه نهایی چالش"],
    comedy: ["شروع اسکچ کمدی!", "سوتی غیرمنتظره 😂", "پانچ‌لاین و میم!", "انفجار خنده آخر"],
    shopping: ["تعیین بودجه چالش", "گشت‌وگذار سریع در مغازه", "مقایسه فاکتور و قیمت", "برنده بهترین خرید"],
    dubbing: ["صحنه اول فیلم کوتاه", "دیالوگ طنز غیرمنتظره", "اوج صداگذاری دراماتیک", "پشت‌صحنه خنده‌ها"],
    reaction: ["شروع بررسی ویدیو", "شوک و واکنش بزرگ!", "تحلیل و کامنتری طنز", "امتیاز نهایی"],
    podcast: ["سؤال اصلی قسمت", "داستان جذاب", "نکته طلایی گفتگو", "جمع‌بندی نهایی"],
    tech: ["نتیجه تست در شروع", "آنباکس و طراحی", "مقایسه عملکرد", "ارزش خرید نهایی"],
    horror: ["شروع ماجرای رازآلود", "سرنخ اول", "اوج تعلیق!", "پایان ضربه‌دار"],
    cooking: ["نمایش غذای نهایی", "تایم‌لپس آماده‌سازی", "پخت و حرارت", "تست طعم و امتیاز"],
  };

  const [, , , accent] = palettes[mode];
  drawNatureBackdropWithOverlay(
    ctx,
    width,
    height,
    t,
    titles[mode][sceneIndex % 4],
    "ویدیوی نمونه — فایل اصلی خودتان را آپلود کنید",
    accent
  );

  // Keep lightweight mode cue in corner when relevant
  ctx.save();
  if (mode === "eating") {
    const sec = Math.floor(localT + sceneIndex * 15);
    const label = `00:${String(sec).padStart(2, "0")}`;
    ctx.fillStyle = "rgba(9,11,16,0.75)";
    ctx.beginPath();
    ctx.roundRect(width * 0.04, height * 0.05, width * 0.18, height * 0.08, 10);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.font = `700 ${Math.round(height * 0.044)}px "JetBrains Mono", monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(label, width * 0.13, height * 0.09);
  }
  ctx.restore();
}

/**
 * Serene nature preview tile shown only when the user explicitly enables
 * the optional second camera (PiP) before uploading a real facecam file.
 */
export function drawDemoFacecamFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number
) {
  const img = getNatureBackdropImage();
  if (img) {
    drawImageCoverWithDrift(ctx, img, w, h, time + 12);
  } else {
    drawProceduralNatureScene(ctx, w, h, time + 12);
  }

  ctx.fillStyle = "rgba(8, 10, 9, 0.28)";
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.direction = "rtl";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.font = `700 ${Math.max(10, Math.round(h * 0.12))}px "Vazirmatn", sans-serif`;
  ctx.shadowColor = "rgba(0,0,0,0.7)";
  ctx.shadowBlur = 8;
  ctx.fillText("دوربین دوم (اختیاری)", w / 2, h * 0.84);
  ctx.restore();
}
