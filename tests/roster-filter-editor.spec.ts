import { test, expect, type Page } from '@playwright/test';

// Roster filter editor layout contract (roster-predicate-filter: "Opening the
// editor does not move the grid"). jsdom does no layout, so the scenario is
// asserted here against the real cascade. The roster itself is auth-gated, so
// the probe injects the summary bar, a stand-in grid, and the editor dialog's
// DOM (the markup RosterPageLayout renders) on a game route whose chunk ships
// controls.css + Modal.css.

// Square stand-in for a gate item icon (the uploads are 128² squares); a data
// URI keeps the probe off the CDN.
const ICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><circle cx="64" cy="64" r="60" fill="%23a070e0"/></svg>',
)}`;

const BAR = `
  <div class="filter-bar" style="--filter-chip-accent: var(--color-brand-primary)">
    <button class="filter-chip filter-open-btn">Filters<span class="filter-open-count">1</span></button>
    <button class="filter-chip active filter-summary">Mindscape · No Outer<span class="filter-summary-x">×</span></button>
    <button class="filter-chip active filter-summary"><img class="filter-chip-icon" src="${ICON}" alt="">Skills · Rose-gated<span class="filter-summary-x">×</span></button>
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
              <button class="filter-chip">Inner pending</button>
              <button class="filter-chip"><img class="filter-chip-icon" src="${ICON}" alt="">Venus-gated</button>
            </div>
          </div>
          <div class="filter-facet" role="group" aria-label="Core">
            <span class="filter-facet-label">Core</span>
            <div class="filter-facet-chips mode-one">
              <button class="filter-chip">Not activated</button>
              <button class="filter-chip">Unfinished</button>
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

// Inserts the editor and waits out its entry animations (overlay fade-in,
// dialog slide-up): measuring mid-slide reads boxes from different frames.
async function openProbeEditor(page: Page) {
  await page.evaluate((editor) => {
    document.getElementById('filter-probe')!.insertAdjacentHTML('beforeend', editor);
  }, EDITOR);
  await page
    .locator('.modal-overlay')
    .evaluate((el) => Promise.all(el.getAnimations({ subtree: true }).map((a) => a.finished)));
}

const gridTop = (page: Page) =>
  page.locator('#filter-probe .probe-grid').evaluate((el) => el.getBoundingClientRect().top);

for (const width of [375, 1280]) {
  test(`opening the filter editor does not move the grid at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await mountProbe(page);
    const before = await gridTop(page);

    await openProbeEditor(page);
    await expect(page.locator('.filter-editor')).toBeVisible();
    expect(await gridTop(page)).toBe(before);

    // The overlay is out of flow and covers the viewport.
    const overlay = await page
      .locator('.modal-overlay')
      .evaluate((el) => getComputedStyle(el).position);
    expect(overlay).toBe('fixed');
  });
}

test('the widest facet (the Mindscape trio) fits the editor at 375px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await mountProbe(page);
  await openProbeEditor(page);
  const body = page.locator('.filter-editor-body');
  await expect(body).toBeVisible();
  const { scrollWidth, clientWidth } = await body.evaluate((el) => ({
    scrollWidth: el.scrollWidth,
    clientWidth: el.clientWidth,
  }));
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
  const chips = page.locator('[aria-label="Mindscape"] .filter-chip');
  await expect(chips).toHaveCount(3);
  const tops = await chips.evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
  expect(new Set(tops).size).toBe(1);
  // The label stacks above its chips on phones instead of taking a column.
  const label = await page.locator('[aria-label="Mindscape"] .filter-facet-label').boundingBox();
  expect(label!.y + label!.height).toBeLessThanOrEqual(tops[0]);
});

test('stacked facets read as separate clusters at 375px', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await mountProbe(page);
  await openProbeEditor(page);
  const m = await page.locator('.filter-row').evaluate((row) => {
    const [a, b] = [...row.querySelectorAll<HTMLElement>('.filter-facet')];
    const box = (el: Element) => el.getBoundingClientRect();
    return {
      firstBorder: getComputedStyle(a).borderTopWidth,
      secondBorder: getComputedStyle(b).borderTopWidth,
      labelToChips:
        box(a.querySelector('.filter-facet-chips')!).top -
        box(a.querySelector('.filter-facet-label')!).bottom,
      facetToFacet:
        box(b.querySelector('.filter-facet-label')!).top -
        box(a.querySelector('.filter-facet-chips')!).bottom,
    };
  });
  expect(m.firstBorder).toBe('0px');
  expect(m.secondBorder).toBe('1px');
  expect(m.facetToFacet).toBeGreaterThan(m.labelToChips * 2);
});

test('narrow editor footer keeps Reset · Cancel · Apply on one line under the count', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await mountProbe(page);
  await openProbeEditor(page);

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

test('a gate item icon sits inside its chip without growing it', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await mountProbe(page);
  await openProbeEditor(page);
  const m = await page.locator('[aria-label="Mindscape"]').evaluate((facet) => {
    const [plain, , gated] = [...facet.querySelectorAll<HTMLElement>('.filter-chip')];
    const icon = gated.querySelector('img')!;
    const fontSize = parseFloat(getComputedStyle(gated).fontSize);
    const r = (el: Element) => el.getBoundingClientRect();
    return {
      plainHeight: r(plain).height,
      gatedHeight: r(gated).height,
      iconHeight: r(icon).height,
      iconWidth: r(icon).width,
      fontSize,
      inside: r(icon).top >= r(gated).top && r(icon).bottom <= r(gated).bottom,
    };
  });
  expect(m.gatedHeight).toBe(m.plainHeight);
  expect(m.iconHeight).toBeCloseTo(m.fontSize * 1.25, 0);
  expect(m.iconWidth).toBeCloseTo(m.iconHeight, 0);
  expect(m.inside).toBe(true);
  const pills = page.locator('.filter-summary');
  const [a, b] = await pills.evaluateAll((els) =>
    els.map((el) => el.getBoundingClientRect().height),
  );
  expect(b).toBe(a);
});
