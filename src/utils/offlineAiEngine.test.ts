import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { VideoSegment } from "../types/editor";
import {
  buildOfflineAiDirectorPlan,
  buildOfflineCoachSuggestions,
  buildOfflineMotionGraphicsPlan,
  buildOfflineShortsCandidates,
  buildOfflineSubtitles,
  isOfflineOrQuotaError,
  parseOfflineCommandIntent,
  runOfflineAiEdit,
} from "./offlineAiEngine.ts";

const sampleSegments: VideoSegment[] = [
  {
    id: "s1",
    start: 0,
    end: 12,
    keep: true,
    label: "شروع ویدیو",
    category: "intro",
    speed: 1,
    filter: "none",
    effect: "none",
    transition: "cut",
    zoomLevel: 1,
    order: 0,
    protected: false,
  },
  {
    id: "s2",
    start: 12,
    end: 30,
    keep: true,
    label: "بخش اصلی",
    category: "climax",
    speed: 1,
    filter: "none",
    effect: "none",
    transition: "cut",
    zoomLevel: 1,
    order: 1,
    protected: true,
  },
];

describe("offlineAiEngine", () => {
  it("detects network, timeout, quota, and API key errors cleanly", () => {
    assert.equal(isOfflineOrQuotaError(new Error("Failed to fetch")), true);
    assert.equal(isOfflineOrQuotaError(new Error("سهمیه درخواست‌های API پر شده")), true);
    assert.equal(isOfflineOrQuotaError(new Error("HTTP 429 RESOURCE_EXHAUSTED")), true);
    assert.equal(isOfflineOrQuotaError(new Error("کلید API نامعتبر است")), true);
    assert.equal(isOfflineOrQuotaError(new Error("فرمت فایل خراب است")), false);
  });

  it("parses natural Persian commands accurately", () => {
    const intent = parseOfflineCommandIntent(
      'رنگ سینمایی کن و سرعت 1.5x بگذار با تیتر «سفر شمال»'
    );
    assert.equal(intent.filter, "cinematic");
    assert.equal(intent.speed, 1.5);
    assert.equal(intent.quotedText, "سفر شمال");
    assert.equal(intent.wantSubtitles, true);
  });

  it("runs offline AI edit while respecting protected clips", () => {
    const result = runOfflineAiEdit({
      prompt: 'رنگ گرم کن، سرعت 1.25x و زیرنویس «لحظه ناب» بگذار',
      duration: 30,
      channelMode: "general",
      segments: sampleSegments,
    });
    assert.equal(result.segments.length, 2);
    assert.equal(result.segments[0].filter, "warm");
    assert.equal(result.segments[0].speed, 1.25);
    // Protected clip untouched
    assert.equal(result.segments[1].filter, "none");
    assert.equal(result.segments[1].speed, 1);
    assert.equal(result.textOverlays.length, 1);
    assert.equal(result.textOverlays[0].text, "لحظه ناب");
  });

  it("builds 3 distinct offline AI director variants", () => {
    const plan = buildOfflineAiDirectorPlan({
      prompt: "یه ادیت تمیز و جذاب بزن",
      duration: 30,
      channelMode: "general",
      segments: sampleSegments,
    });
    assert.equal(plan.variants.length, 3);
    assert.equal(plan.variants[0].segments[1].filter, "none"); // protected preserved
  });

  it("builds valid offline shorts, motion graphics, subtitles, and coach tips", () => {
    const shorts = buildOfflineShortsCandidates({
      duration: 45,
      count: 3,
      minDur: 8,
      maxDur: 20,
      segments: sampleSegments,
    });
    assert.equal(shorts.length, 3);
    assert.ok(shorts[0].end > shorts[0].start);

    const mg = buildOfflineMotionGraphicsPlan({
      duration: 30,
      styleId: "cinematic_minimal",
      intensity: 0.8,
      includeAtmosphere: true,
      includeTransitions: true,
      includeSfx: true,
      segments: sampleSegments,
    });
    assert.ok(mg.textOverlays.length > 0);
    assert.ok(mg.fxClips.length > 0);
    assert.ok(mg.animatedOverlays.length > 0);

    const subs = buildOfflineSubtitles({
      duration: 30,
      style: "subtitle",
      topicHint: "روزمره",
      segments: sampleSegments,
    });
    assert.equal(subs.length, 2);

    const coach = buildOfflineCoachSuggestions({
      aspectRatio: "9:16",
      segmentCount: 1,
      textCount: 0,
      sfxCount: 0,
      fxCount: 0,
    });
    assert.equal(coach.suggestions.length, 3);
  });
});
