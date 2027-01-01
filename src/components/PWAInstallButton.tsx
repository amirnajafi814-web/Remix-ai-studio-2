import { useState } from "react";
import { Download, Laptop, Smartphone, Wifi, X } from "lucide-react";
import { usePWAInstall } from "../hooks/usePWAInstall";
import { clearAppCachesAndReload } from "../utils/cacheRecovery";

interface PWAInstallButtonProps {
  compact?: boolean;
  showGuideWhenUnavailable?: boolean;
  variant?: "dark" | "glass";
}

type InstallTab = "android" | "ios" | "desktop";

export function PWAInstallButton({
  compact = false,
  showGuideWhenUnavailable = false,
  variant = "dark",
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } =
    usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [tab, setTab] = useState<InstallTab>(() =>
    isIOS ? "ios" : isAndroid ? "android" : "desktop"
  );
  const [clearing, setClearing] = useState(false);

  if (isInstalled) {
    return null;
  }

  const canShowDirect = isInstallable;
  const canShowGuide = isIOS || (showGuideWhenUnavailable && !isInstallable);

  if (!canShowDirect && !canShowGuide) {
    return null;
  }

  const baseClass =
    variant === "glass"
      ? compact
        ? "inline-flex items-center justify-center gap-1 h-9 w-9 sm:w-auto sm:px-3 text-xs font-bold text-[#140D08] bg-gradient-to-l from-amber-300 to-orange-400 hover:from-amber-200 hover:to-orange-300 border border-amber-200/50 backdrop-blur-md rounded-full whitespace-nowrap shrink-0 cursor-pointer shadow-sm transition-colors"
        : "inline-flex items-center gap-1.5 h-9 px-3.5 text-xs font-bold text-[#140D08] bg-gradient-to-l from-amber-300 to-orange-400 hover:from-amber-200 hover:to-orange-300 border border-amber-200/50 backdrop-blur-md rounded-full whitespace-nowrap shrink-0 cursor-pointer shadow-sm transition-colors"
      : compact
        ? "inline-flex items-center gap-1 p-2 text-xs font-medium text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
        : "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 rounded-lg whitespace-nowrap shrink-0 cursor-pointer";

  return (
    <>
      <button
        type="button"
        data-testid="pwa-install-btn"
        aria-label={canShowDirect ? "نصب برنامه" : "راهنمای نصب برنامه"}
        onClick={() => {
          if (canShowDirect) {
            void install();
          } else {
            setTab(isIOS ? "ios" : isAndroid ? "android" : "desktop");
            setShowGuide(true);
          }
        }}
        title="نصب برنامه روی گوشی، تبلت، لپ‌تاپ یا کامپیوتر"
        className={baseClass}
      >
        {canShowDirect ? (
          <Download className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
        )}
        {compact ? (
          variant === "glass" ? (
            <span className="hidden sm:inline">{canShowDirect ? "نصب برنامه" : "نصب اپ"}</span>
          ) : null
        ) : (
          <span>{canShowDirect ? "نصب برنامه" : "نصب روی گوشی"}</span>
        )}
      </button>

      {showGuide && (
        <div
          dir="rtl"
          role="dialog"
          aria-modal="true"
          aria-label="راهنمای نصب برنامه روی گوشی و کامپیوتر"
          data-testid="pwa-install-modal"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/78 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-[#1A1310] border border-amber-200/[0.16] overflow-hidden shadow-2xl text-[#FBF4ED]">
            <div
              data-style-modal-header="true"
              className="px-4 py-3.5 border-b border-amber-200/[0.1] flex items-center justify-between gap-2"
            >
              <div>
                <h3 className="text-sm font-black text-[#FBF4ED]">
                  نصب «تدوینگر» روی گوشی و کامپیوتر
                </h3>
                <p className="text-[10.5px] text-amber-100/65 mt-0.5">
                  بدون افت کیفیت، همراه با هوش مصنوعی آنلاین و بکاپ آفلاین
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="بستن راهنمای نصب"
                className="w-8 h-8 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 inline-flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 space-y-3">
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#110C0A] border border-amber-200/[0.1]">
                {([
                  { id: "android", label: "اندروید", Icon: Smartphone },
                  { id: "ios", label: "آیفون / آیپد", Icon: Smartphone },
                  { id: "desktop", label: "کامپیوتر / لپ‌تاپ", Icon: Laptop },
                ] as const).map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    data-testid={`install-tab-${id}`}
                    onClick={() => setTab(id)}
                    className={`h-8 px-1.5 rounded-lg text-[10.5px] font-bold inline-flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      tab === id
                        ? "bg-amber-400 text-[#140D08]"
                        : "text-amber-100/70 hover:bg-white/[0.06]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                ))}
              </div>

              {tab === "android" && (
                <div className="text-xs leading-6 text-slate-200 space-y-2 rounded-xl bg-[#140F0D] border border-white/[0.08] p-3">
                  <p>
                    ۱. لینک نسخه <strong>آنلاین</strong> را در مرورگر <strong>Chrome</strong> گوشی باز کنید.
                  </p>
                  <p>
                    ۲. منوی سه‌نقطه بالا را بزنید و گزینه <strong>«نصب برنامه»</strong> یا{" "}
                    <strong>«افزودن به صفحه اصلی»</strong> را انتخاب کنید.
                  </p>
                  <p className="text-[11px] text-amber-200/80">
                    نکته: با این روش نصب (PWA)، هم هوش مصنوعی آنلاین بدون خطای API کار می‌کند و هم نسخه آفلاین خودکار به‌روزرسانی می‌شود.
                  </p>
                </div>
              )}

              {tab === "ios" && (
                <div className="text-xs leading-6 text-slate-200 space-y-2 rounded-xl bg-[#140F0D] border border-white/[0.08] p-3">
                  <p>
                    ۱. لینک نسخه <strong>آنلاین</strong> را در مرورگر <strong>Safari</strong> باز کنید.
                  </p>
                  <p>
                    ۲. دکمه <strong>Share</strong> (مربع با فلش بالا) را بزنید.
                  </p>
                  <p>
                    ۳. گزینه <strong>Add to Home Screen</strong> را انتخاب و تأیید کنید تا اپ تمام‌صفحه نصب شود.
                  </p>
                </div>
              )}

              {tab === "desktop" && (
                <div className="text-xs leading-6 text-slate-200 space-y-2 rounded-xl bg-[#140F0D] border border-white/[0.08] p-3">
                  <p>
                    ۱. در <strong>Chrome</strong> یا <strong>Edge</strong> (ویندوز / مک / لینوکس)، آیکون{" "}
                    <strong>Install / نصب</strong> را در سمت راست نوار آدرس بزنید.
                  </p>
                  <p>
                    ۲. پس از نصب، از داخل استودیو → <strong>«پروکسی و گوشی»</strong> می‌توانید حالت{" "}
                    <strong>لپ‌تاپ</strong> یا <strong>کامپیوتر حرفه‌ای (PC / Pro)</strong> را برای ادیت سریع‌تر ویدیوهای سنگین فعال کنید.
                  </p>
                  <p className="text-[11px] text-amber-200/75">
                    اگر فایل APK مستقل خواستید، آدرس منتشرشده آنلاین را در PWABuilder وارد کنید؛ اتصال مستقیم سرور AI داخل کد فعال شده است.
                  </p>
                </div>
              )}

              <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-2.5 flex items-start gap-2 text-[11px] leading-5 text-emerald-100">
                <Wifi className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  در حالت نصب‌شده، اگر اینترنت وصل باشد هوش مصنوعی آنلاین مستقیم به سرور متصل می‌شود؛ اگر اینترنت قطع شود یا فیلتر باشد، موتور محلی آفلاین خودکار جایگزین می‌شود.
                </span>
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  className="flex-1 h-9 rounded-xl text-xs font-black bg-gradient-to-l from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-[#140D08] cursor-pointer"
                >
                  متوجه شدم
                </button>
                <button
                  type="button"
                  disabled={clearing}
                  onClick={() => {
                    setClearing(true);
                    void clearAppCachesAndReload();
                  }}
                  className="h-9 px-3 rounded-xl text-[11px] font-bold bg-white/[0.08] hover:bg-white/[0.15] border border-white/[0.12] text-amber-100 cursor-pointer whitespace-nowrap disabled:opacity-60"
                >
                  {clearing ? "در حال پاک‌سازی..." : "رفع خطا و پاک‌سازی کش"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
