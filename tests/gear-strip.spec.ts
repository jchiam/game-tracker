import { test, expect } from '@playwright/test';

// Gear strip layout contract (shared-gear-piece-rating: "Opened at a slot").
// jsdom does no layout, so the scenario is asserted here against the real
// cascade. The roster is auth-gated, so the probe injects the markup that
// EquipmentEditorShell and GearStrip render, on a game route that ships their CSS.

const SLOTS = ['Head', 'Hands', 'Body', 'Feet', 'Sphere', 'Rope'];

const EDITOR = `
  <div class="modal-overlay">
    <div class="modal-content relic-editor">
      <div class="modal-header"><h2>Relics</h2><button class="close-btn">✕</button></div>
      <div class="modal-tabs">
        <button class="tab-btn active">Equip Relics</button>
        <button class="tab-btn">Build Preferences</button>
      </div>
      <div class="gear-strip">
        <p class="gear-strip-note">How well each piece matches your target</p>
        <div class="gear-strip-groups">
          <ul class="gear-strip-cells">${SLOTS.map(
            (slot) => `
            <li class="gear-strip-item"><button class="gear-strip-cell">
              <span class="gear-strip-slot">${slot}</span>
              <span class="gear-grade grade-c">C</span>
              <span class="gear-strip-mark">Farm 1st</span>
            </button></li>`,
          ).join('')}
          </ul>
        </div>
      </div>
      <div class="modal-body relic-editor-body">${SLOTS.map(
        (slot) => `
        <div class="equip-slot-card" data-slot="${slot}">
          <div class="equip-slot-header" tabindex="-1">${slot}</div>
          <div style="height: 300px"></div>
        </div>`,
      ).join('')}
      </div>
      <div class="modal-footer"><button class="btn primary-action">Done</button></div>
    </div>
  </div>`;

for (const width of [375, 1280]) {
  test(`gear strip stays visible when opened at the last slot at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('/honkai-star-rail');
    await page.waitForSelector('h1');
    await page.evaluate((html) => document.body.insertAdjacentHTML('beforeend', html), EDITOR);
    await page
      .locator('.modal-overlay')
      .evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));

    // What useScrollAnchor does on open.
    await page
      .locator('.equip-slot-card[data-slot="Rope"]')
      .evaluate((el) => el.scrollIntoView({ block: 'start' }));

    const body = page.locator('.relic-editor-body');
    expect(await body.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
    await expect(page.locator('.gear-strip')).toBeInViewport({ ratio: 1 });
    await expect(page.locator('[data-slot="Rope"] .equip-slot-header')).toBeInViewport({
      ratio: 1,
    });

    const strip = (await page.locator('.gear-strip').boundingBox())!;
    const scroller = (await body.boundingBox())!;
    expect(strip.y + strip.height).toBeLessThanOrEqual(scroller.y + 1);

    // Every cell fits: neither the strip nor a cell's text overflows sideways.
    const overflowing = await page
      .locator('.gear-strip, .gear-strip-cell')
      .evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth).length);
    expect(overflowing).toBe(0);
  });
}
