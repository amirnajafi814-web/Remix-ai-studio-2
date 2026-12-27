import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  MEME_PRESETS,
  TEXT_COLOR_SWATCHES,
  TEXT_STYLE_PRESETS,
  TEXT_TEMPLATES,
} from "./presets";

describe("memes, stickers, and text presets", () => {
  it("contains unique meme IDs across image, fa, en, and sticker groups", () => {
    const ids = new Set<string>();
    const counts = { image: 0, fa: 0, en: 0, sticker: 0 };

    for (const preset of MEME_PRESETS) {
      assert.ok(!ids.has(preset.id), `Duplicate meme id: ${preset.id}`);
      ids.add(preset.id);
      counts[preset.group] += 1;

      if (preset.kind === "image") {
        assert.ok(preset.imageUrl && preset.imageUrl.startsWith("/src/assets/images/"));
      } else if (preset.kind === "sticker") {
        assert.ok(Boolean(preset.emoji), `Sticker missing emoji: ${preset.id}`);
        assert.ok(Boolean(preset.badgeText), `Sticker missing badgeText: ${preset.id}`);
      } else {
        assert.ok(Boolean(preset.badgeText), `Card missing badgeText: ${preset.id}`);
      }
    }

    assert.ok(counts.image >= 8);
    assert.ok(counts.fa >= 10);
    assert.ok(counts.en >= 8);
    assert.ok(counts.sticker >= 8);
  });

  it("defines 10 unique text styles with valid colors and templates", () => {
    assert.equal(TEXT_STYLE_PRESETS.length, 10);
    const styleIds = new Set(TEXT_STYLE_PRESETS.map((s) => s.id));
    assert.equal(styleIds.size, 10);

    for (const swatch of TEXT_COLOR_SWATCHES) {
      assert.match(swatch.hex, /^#[0-9A-Fa-f]{6}$/);
    }

    for (const tpl of TEXT_TEMPLATES) {
      assert.ok(styleIds.has(tpl.style), `Template references unknown style: ${tpl.style}`);
      assert.ok(tpl.text.trim().length > 0);
    }
  });
});
