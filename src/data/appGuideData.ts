/**
 * Single source of truth for the categorized Persian Studio Guide & auto-updating changelog.
 * Whenever a new feature ships, bump `APP_GUIDE_VERSION` and prepend items to `APP_LATEST_UPDATES`
 * so the "جدید" badge automatically notifies users in both WelcomeScreen and TopBar.
 */
export const APP_GUIDE_VERSION = "4.1";
export const APP_GUIDE_UPDATED_LABEL =
  "آپدیت ۴.۱ — راهنمای کامل صفر تا صد، رفع خطای API در حالت نصب، بازیابی سریع کش تدوین‌بین و بهبود سرعت و تایم‌لاین";

export const GUIDE_SEEN_STORAGE_KEY = "tadvingar_guide_seen_version";

export interface GuideChangelogItem {
  id: string;
  title: string;
  desc: string;
  badge: string;
}

export const APP_LATEST_UPDATES: GuideChangelogItem[] = [
  {
    id: "tadvinbin-cache-recovery",
    title: "بازنشانی هوشمند کش و محافظ خطای تدوین‌بین",
    desc: "اگر کش قدیمی مرورگر مانع باز شدن تدوین‌بین شود، برنامه خودکار بازیابی می‌شود و دکمه «پاک‌سازی کش» نیز در بالای تدوین‌بین و راهنما قرار گرفته است (بدون پاک شدن پروژه‌ها).",
    badge: "جدید ۴.۱",
  },
  {
    id: "pwa-mobile-ai-fix",
    title: "نصب گوشی و کامپیوتر + رفع خطای API هوش مصنوعی",
    desc: "راهنمای نصب جداگانه برای اندروید، آیفون و کامپیوتر/لپ‌تاپ اضافه شد، اتصال مستقیم سرور آنلاین AI برای حالت نصب‌شده فعال شد و CORS سرور تنظیم گردید.",
    badge: "جدید ۴.۱",
  },
  {
    id: "guide-zero-to-hundred",
    title: "راهنمای کامل صفر تا صد (قابل جستجو)",
    desc: "دکمه «راهنما» با ۵ تب منظم (شروع سریع، هوش مصنوعی، تایم‌لاین، نصب و پروکسی کامپیوتر/گوشی، تازه‌ها و لینک‌ها) و سازگاری کامل با تم روشن و تیره بازطراحی شد.",
    badge: "جدید ۴.۱",
  },
  {
    id: "speed-and-pc-proxy",
    title: "افزایش سرعت باز شدن + پروکسی سریع لپ‌تاپ و کامپیوتر",
    desc: "کد برنامه برای بارگذاری سریع‌تر بخش‌بندی شد و حالت‌های «لپ‌تاپ» و «PC / Pro» در دسترس سریع نوار پروکسی قرار گرفتند.",
    badge: "جدید ۴.۱",
  },
  {
    id: "timeline-precision-tools",
    title: "بهبود دقت تایم‌لاین بدون دست زدن به ابزارهای قبلی",
    desc: "دکمه‌های پرش دقیق یک‌دهم ثانیه (-0.1s / +0.1s) و نمایشگر زنده مدت زمان مفید و حذف‌شده به نوار تایم‌لاین اضافه شد.",
    badge: "جدید ۴.۱",
  },
  {
    id: "curated-themes",
    title: "۶ تم رنگی اختصاصی از روشن تا تاریک",
    desc: "پالت «تم» در نوار بالای صفحه شروع و استودیو با ۶ تم کهربا، اقیانوس، جنگل، آلویی، کِرِم روزانه و مه قطبی.",
    badge: "نسخه ۴.۰",
  },
];

export function hasUnseenGuideUpdate(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(GUIDE_SEEN_STORAGE_KEY) !== APP_GUIDE_VERSION;
  } catch {
    return false;
  }
}

export function markGuideUpdateSeen(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(GUIDE_SEEN_STORAGE_KEY, APP_GUIDE_VERSION);
  } catch {
    // ignore storage errors
  }
}
