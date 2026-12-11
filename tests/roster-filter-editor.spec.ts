import { test, expect, type Page } from '@playwright/test';

// Roster filter editor layout contract (roster-predicate-filter: "Opening the
// editor does not move the grid"). jsdom does no layout, so the scenario is
// asserted here against the real cascade. The roster itself is auth-gated, so
// the probe injects the summary bar, a stand-in grid, and the editor dialog's
// DOM (the markup RosterPageLayout renders) on a game route whose chunk ships
// controls.css + Modal.css.

const BAR = `
  <div class="filter-bar" style="--filter-chip-accent: var(--color-brand-primary)">
    <button class="filter-chip filter-open-btn">Filters<span class="filter-open-count">1</span></button>
    <button class="filter-chip active filter-summary">Mindscape · No Outer<span class="filter-summary-x">×</span></button>
    <button class="filter-clear-btn">Clear</button>
  </div>`;

const EDITOR = `
  <div class="modal-overlay">
    <div class="modal-content filter-editor">
      <div class="modal-header"><h2>Filters</h2><button class="close-btn">✕</button></div>
      <div class="modal-body filter-editor-body">
        <div class="filter-row" style="--filter-chip-accent: var(--color-brand-primary)">
          <div class="filter-facet" role="group" aria-label="Mindscape">
            <span class="filter-facet-label">Mindscape</span>
            <div class="filter-facet-chips mode-one">
              <button class="filter-chip active">No Outer</button>
              <button class="filter-chip">No Inner</button>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <div class="filter-editor-footer">
          <span class="filter-editor-count">12 of 40 match</span>
          <button class="filter-clear-btn" data-probe="reset">Reset</button>
          <button class="btn secondary-action" data-probe="cancel">Cancel</button>
          <button class="btn primary-action" data-probe="apply">Apply</button>
        </div>
      </div>
    </div>
  </div>`;

async function mountProbe(page: Page) {
  await page.goto('/persona-5-phantom-x');
  await page.waitForSelector('h1');
  await page.evaluate((bar) => {
    const root = document.createElement('div');
    root.id = 'filter-probe';
    root.innerHTML = `${bar}<section class="probe-grid" style="height: 200px"></section>`;
    document.body.prepend(root);
  }, BAR);
}

const gridTop = (page: Page) =>
  page.locator('#filter-probe .probe-grid').evaluate((el) => el.getBoundingClientRect().top);

for (const width of [375, 1280]) {
  test(`opening the filter editor does not move the grid at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await mountProbe(page);
    const before = await gridTop(page);

    await page.evaluate((editor) => {
      document.getElementById('filter-probe')!.insertAdjacentHTML('beforeend', editor);
    }, EDITOR);
    await expect(page.locator('.filter-editor')).toBeVisible();
    expect(await gridTop(page)).toBe(before);

    // The overlay is out of flow and covers the viewport.
    const overlay = await page
      .locator('.modal-overlay')
      .evaluate((el) => getComputedStyle(el).position);
    expect(overlay).toBe('fixed');
  });
}

test('narrow editor footer keeps Reset · Cancel · Apply on one line under the count', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await mountProbe(page);
  await page.evaluate((editor) => {
    document.getElementById('filter-probe')!.insertAdjacentHTML('beforeend', editor);
  }, EDITOR);

  const box = async (sel: string) => (await page.locator(sel).boundingBox())!;
  const count = await box('.filter-editor-count');
  const reset = await box('[data-probe="reset"]');
  const cancel = await box('[data-probe="cancel"]');
  const apply = await box('[data-probe="apply"]');

  // Same line = vertical overlap (a wrapped button would sit fully below).
  const sameLine = (a: { y: number; height: number }, b: { y: number; height: number }) =>
    a.y < b.y + b.height && b.y < a.y + a.height;
  expect(sameLine(apply, cancel)).toBe(true);
  expect(sameLine(reset, cancel)).toBe(true);
  expect(count.y + count.height).toBeLessThanOrEqual(cancel.y);
});
