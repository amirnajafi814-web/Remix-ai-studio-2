import assert from "node:assert/strict";
import test from "node:test";
import {
  DEFAULT_REMOTE_API_ORIGIN,
  resolveApiUrl,
  shouldRetryOnRemoteOrigin,
} from "./aiClient.ts";

test("resolveApiUrl keeps relative path on regular web origins", () => {
  assert.equal(
    resolveApiUrl("/api/ai-edit", {
      protocol: "https:",
      origin: "https://example.com",
      hostname: "example.com",
    }),
    "/api/ai-edit"
  );
  assert.equal(
    resolveApiUrl("api/ai-health", {
      protocol: "http:",
      origin: "http://localhost:3000",
      hostname: "localhost",
    }),
    "/api/ai-health"
  );
});

test("resolveApiUrl routes packaged APK/WebView origins to remote AI backend", () => {
  assert.equal(
    resolveApiUrl("/api/ai-edit", {
      protocol: "file:",
      origin: "null",
      hostname: "",
    }),
    `${DEFAULT_REMOTE_API_ORIGIN}/api/ai-edit`
  );
  assert.equal(
    resolveApiUrl("/api/ai-edit", {
      protocol: "https:",
      origin: "https://appassets.androidplatform.net",
      hostname: "appassets.androidplatform.net",
    }),
    `${DEFAULT_REMOTE_API_ORIGIN}/api/ai-edit`
  );
  assert.equal(
    resolveApiUrl("/api/ai-shorts", {
      protocol: "capacitor:",
      origin: "capacitor://localhost",
      hostname: "localhost",
    }),
    `${DEFAULT_REMOTE_API_ORIGIN}/api/ai-shorts`
  );
});

test("shouldRetryOnRemoteOrigin detects static HTML/404 responses on relative URLs only", () => {
  assert.equal(shouldRetryOnRemoteOrigin("/api/ai-edit", 404, "", null), true);
  assert.equal(
    shouldRetryOnRemoteOrigin("/api/ai-edit", 200, "<!doctype html><html></html>", null),
    true
  );
  assert.equal(
    shouldRetryOnRemoteOrigin("https://remote.example/api/ai-edit", 404, "", null),
    false
  );
  assert.equal(
    shouldRetryOnRemoteOrigin("/api/ai-edit", 200, '{"ok":true}', { ok: true }),
    false
  );
});
