import test from "node:test";
import assert from "node:assert/strict";
import { CHANNEL_MODES } from "../data/channelModes";
import {
  EXPORT_FPS_STEPS,
  EXPORT_RESOLUTION_STEPS,
  buildExportFilename,
  computeOutputDimensions,
  getFpsBitrateFactor,
  getRecommendedVideoBitrate,
  verifyExportContainerHeader,
} from "./exportPlanner";
import { encodeAnimatedGif } from "./gifEncoder";
import { buildAiStyleContextNote, getStyleWorkspaceBlueprint } from "./stylePresets";

test("computeOutputDimensions supports 240p through 8K with even dimensions", () => {
  for (const ratio of ["16:9", "9:16", "1:1"] as const) {
    let prevPixels = 0;
    for (const res of EXPORT_RESOLUTION_STEPS) {
      const { width, height } = computeOutputDimensions(ratio, res);
      assert.equal(width % 2, 0, `${ratio} ${res} width must be even`);
      assert.equal(height % 2, 0, `${ratio} ${res} height must be even`);
      const pixels = width * height;
      assert.ok(pixels > prevPixels, `${ratio} ${res} should strictly exceed previous tier`);
      prevPixels = pixels;
    }
  }
  assert.deepEqual(computeOutputDimensions("16:9", "240p"), { width: 428, height: 240 });
  assert.deepEqual(computeOutputDimensions("16:9", "2k"), { width: 2560, height: 1440 });
  assert.deepEqual(computeOutputDimensions("16:9", "8k"), { width: 7680, height: 4320 });
});

test("FPS bitrate scaling is strictly monotonic across 24..120 fps", () => {
  let prevFactor = 0;
  for (const fps of EXPORT_FPS_STEPS) {
    const factor = getFpsBitrateFactor(fps);
    assert.ok(factor > prevFactor, `fps ${fps} factor must increase`);
    prevFactor = factor;
  }
  const br24 = getRecommendedVideoBitrate("1080p", 24, "high", null, "h264");
  const br60 = getRecommendedVideoBitrate("1080p", 60, "high", null, "h264");
  const br120 = getRecommendedVideoBitrate("1080p", 120, "high", null, "h264");
  assert.ok(br24 < br60 && br60 < br120);
  const brAv1 = getRecommendedVideoBitrate("1080p", 60, "high", null, "av1");
  assert.ok(brAv1 < br60, "AV1 recommended bitrate should be smaller than H.264");
});

test("encodeAnimatedGif produces valid GIF89a binary with trailer", () => {
  const w = 16;
  const h = 16;
  const frame1 = new Uint8ClampedArray(w * h * 4);
  const frame2 = new Uint8ClampedArray(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    frame1[i * 4] = 245;
    frame1[i * 4 + 1] = 158;
    frame1[i * 4 + 2] = 11;
    frame1[i * 4 + 3] = 255;

    frame2[i * 4] = 30;
    frame2[i * 4 + 1] = 200;
    frame2[i * 4 + 2] = 120;
    frame2[i * 4 + 3] = 255;
  }
  const bytes = encodeAnimatedGif(w, h, [
    { rgba: frame1, delayMs: 120 },
    { rgba: frame2, delayMs: 120 },
  ]);
  assert.ok(bytes.length > 800);
  assert.equal(bytes[bytes.length - 1], 0x3b, "GIF must end with trailer 0x3B");
  const check = verifyExportContainerHeader(bytes, "gif");
  assert.equal(check.valid, true);
  assert.equal(buildExportFilename("my clip", "gif", "480p"), "my-clip-480p.gif");
});

test("all channel modes have complete workspace blueprints and AI style context", () => {
  for (const mode of CHANNEL_MODES) {
    const bp = getStyleWorkspaceBlueprint(mode.id);
    assert.ok(["16:9", "9:16", "1:1"].includes(bp.recommendedAspectRatio));
    assert.ok(bp.recommendedTargetMinutes > 0);
    assert.ok(bp.starterAiPrompt.length > 15);
    const note = buildAiStyleContextNote(mode.id, "زیرنویس درشت");
    assert.ok(note.includes(mode.name));
    assert.ok(note.includes("زیرنویس درشت"));
  }
});
