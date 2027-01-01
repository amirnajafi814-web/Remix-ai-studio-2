import { mapFriendlyAiError, safeParseJsonObject } from "./aiResponse";

export const DEFAULT_REMOTE_API_ORIGIN =
  "https://ais-pre-cvus5vhlejpnw5pmtkbrsu-916068173365.us-east1.run.app";

export interface ResolveApiUrlEnv {
  protocol?: string;
  origin?: string;
  hostname?: string;
  remoteOrigin?: string;
}

/**
 * Resolves the target API URL safely across web browsers, installed PWAs,
 * and packaged mobile WebViews/APKs (file:, capacitor:, ionic:, androidplatform.net).
 */
export function resolveApiUrl(url: string, env?: ResolveApiUrlEnv): string {
  if (/^https?:\/\//i.test(url)) {
    return url;
  }
  const normalizedPath = url.startsWith("/") ? url : `/${url}`;
  const loc =
    env ??
    (typeof window !== "undefined" && window.location
      ? {
          protocol: window.location.protocol,
          origin: window.location.origin,
          hostname: window.location.hostname,
        }
      : { protocol: "https:", origin: "", hostname: "" });

  const remoteOrigin = (
    env?.remoteOrigin ||
    (typeof import.meta !== "undefined" &&
      (import.meta as { env?: { VITE_API_BASE_URL?: string } }).env?.VITE_API_BASE_URL) ||
    DEFAULT_REMOTE_API_ORIGIN
  ).replace(/\/+$/, "");

  const protocol = (loc.protocol || "").toLowerCase();
  const origin = (loc.origin || "").toLowerCase();
  const hostname = (loc.hostname || "").toLowerCase();

  const isPackagedOrigin =
    protocol === "file:" ||
    protocol === "capacitor:" ||
    protocol === "ionic:" ||
    protocol === "app:" ||
    origin === "null" ||
    hostname === "appassets.androidplatform.net" ||
    hostname === "localhost" && protocol !== "http:" && protocol !== "https:";

  if (isPackagedOrigin && remoteOrigin) {
    return `${remoteOrigin}${normalizedPath}`;
  }

  return normalizedPath;
}

/**
 * Returns true when a relative same-origin API call failed because the host
 * lacks a live backend (e.g. static offline shell / packaged wrapper returning HTML/404),
 * so we can retry once against the live remote AI server.
 */
export function shouldRetryOnRemoteOrigin(
  resolvedUrl: string,
  status: number,
  rawText: string,
  parsed: Record<string, unknown> | null
): boolean {
  if (/^https?:\/\//i.test(resolvedUrl)) return false;
  if (status === 404 || status === 405) return true;
  if (!parsed && /^\s*<(?:!doctype|html)/i.test(rawText || "")) return true;
  return false;
}

export interface PostAiJsonOptions {
  signal?: AbortSignal;
  timeoutMs?: number;
  contextLabel?: string;
}

/**
 * Reliable client-side AI request helper:
 * - Resolves API origin cleanly for installed phones/APKs/PWAs
 * - Falls back to the live remote AI backend if a static shell returns HTML/404
 * - Supports external AbortSignal (user Cancel button) + automatic timeout
 * - Safely parses response text so HTML 502/504 proxy pages never throw SyntaxError
 * - Returns clear, friendly Persian error messages
 */
export async function postAiJson<T = Record<string, unknown>>(
  url: string,
  payload: unknown,
  options: PostAiJsonOptions = {}
): Promise<T> {
  const { signal: externalSignal, timeoutMs = 95_000, contextLabel = "هوش مصنوعی" } = options;

  const ctrl = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => ctrl.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      const abortErr = new Error("درخواست توسط کاربر متوقف شد.");
      abortErr.name = "AbortError";
      throw abortErr;
    }
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }

  const timer = window.setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, timeoutMs);

  const attemptFetch = async (targetUrl: string) => {
    const res = await fetch(targetUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: ctrl.signal,
      body: JSON.stringify(payload),
    });
    const rawText = await res.text();
    const parsed = safeParseJsonObject(rawText);
    return { res, rawText, parsed };
  };

  try {
    const initialUrl = resolveApiUrl(url);
    let { res, rawText, parsed } = await attemptFetch(initialUrl);

    if (shouldRetryOnRemoteOrigin(initialUrl, res.status, rawText, parsed)) {
      const remoteUrl = `${DEFAULT_REMOTE_API_ORIGIN}${url.startsWith("/") ? url : `/${url}`}`;
      const retried = await attemptFetch(remoteUrl);
      res = retried.res;
      rawText = retried.rawText;
      parsed = retried.parsed;
    }

    if (!res.ok) {
      const serverErr =
        parsed && typeof parsed.error === "string" ? parsed.error : "";
      throw new Error(
        serverErr || mapFriendlyAiError(res.status, rawText.slice(0, 120), contextLabel)
      );
    }

    if (!parsed) {
      throw new Error(`پاسخ نامعتبر از سرور ${contextLabel} دریافت شد. لطفاً دوباره امتحان کنید.`);
    }

    return parsed as T;
  } catch (err: unknown) {
    if (timedOut) {
      throw new Error(mapFriendlyAiError(504, "timeout", contextLabel));
    }
    if ((err as { name?: string })?.name === "AbortError") {
      throw err;
    }
    if (err instanceof Error) {
      if (/Failed to fetch|NetworkError/i.test(err.message)) {
        throw new Error(`ارتباط با سرور ${contextLabel} قطع شد. اینترنت را بررسی کرده و دوباره تلاش کنید.`);
      }
      throw err;
    }
    throw new Error(mapFriendlyAiError(500, "", contextLabel));
  } finally {
    window.clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}

export interface PostRawBinaryOptions extends PostAiJsonOptions {
  headers?: Record<string, string>;
}

/**
 * Reliable binary upload helper (e.g. raw MP4/WebM video analysis):
 * - Automatic remote API fallback for installed mobile/APK wrappers
 * - Automatic AbortController timeout so mobile networks never hang forever
 * - Safe JSON parsing that shields against HTML 502/413 proxy error pages
 */
export async function postRawBinaryJson<T = Record<string, unknown>>(
  url: string,
  body: BodyInit,
  options: PostRawBinaryOptions = {}
): Promise<T> {
  const {
    signal: externalSignal,
    timeoutMs = 180_000,
    contextLabel = "آپلود و تحلیل ویدیو",
    headers = {},
  } = options;

  const ctrl = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => ctrl.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      const abortErr = new Error("درخواست توسط کاربر متوقف شد.");
      abortErr.name = "AbortError";
      throw abortErr;
    }
    externalSignal.addEventListener("abort", onExternalAbort, { once: true });
  }

  const timer = window.setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, timeoutMs);

  const attemptFetch = async (targetUrl: string) => {
    const res = await fetch(targetUrl, {
      method: "POST",
      headers,
      signal: ctrl.signal,
      body,
    });
    const rawText = await res.text();
    const parsed = safeParseJsonObject(rawText);
    return { res, rawText, parsed };
  };

  try {
    const initialUrl = resolveApiUrl(url);
    let { res, rawText, parsed } = await attemptFetch(initialUrl);

    if (shouldRetryOnRemoteOrigin(initialUrl, res.status, rawText, parsed)) {
      const remoteUrl = `${DEFAULT_REMOTE_API_ORIGIN}${url.startsWith("/") ? url : `/${url}`}`;
      const retried = await attemptFetch(remoteUrl);
      res = retried.res;
      rawText = retried.rawText;
      parsed = retried.parsed;
    }

    if (!res.ok) {
      const serverErr =
        parsed && typeof parsed.error === "string" ? parsed.error : "";
      throw new Error(
        serverErr || mapFriendlyAiError(res.status, rawText.slice(0, 120), contextLabel)
      );
    }

    if (!parsed) {
      throw new Error(`پاسخ نامعتبر از سرور ${contextLabel} دریافت شد. لطفاً دوباره امتحان کنید.`);
    }

    return parsed as T;
  } catch (err: unknown) {
    if (timedOut) {
      throw new Error(mapFriendlyAiError(504, "timeout", contextLabel));
    }
    if ((err as { name?: string })?.name === "AbortError") {
      throw err;
    }
    if (err instanceof Error) {
      if (/Failed to fetch|NetworkError/i.test(err.message)) {
        throw new Error(`ارتباط با سرور ${contextLabel} قطع شد. اینترنت یا حجم فایل را بررسی کنید.`);
      }
      throw err;
    }
    throw new Error(mapFriendlyAiError(500, "", contextLabel));
  } finally {
    window.clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener("abort", onExternalAbort);
    }
  }
}
