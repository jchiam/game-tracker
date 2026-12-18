import { test, expect, type Page } from '@playwright/test';

// Grind Brief contract (shared-grind-brief). The roster is auth-gated and the
// suite runs signed out, so this covers what a signed-out browser can reach:
// no brief without a session, on any game. The strip's layout is asserted
// against the real cascade with a probe — jsdom does no layout — by injecting
// the markup GrindBrief renders above a stand-in grid on a game route whose
// chunk ships GrindBrief.css + PriorityView.css. Row content, ordering, row
// activation, and the search / filter hide rule are covered by the unit tests,
// which can supply a session and parties.

const ROSTER_PATHS = [
  '/honkai-star-rail',
  '/zenless-zone-zero',
  '/reverse-1999',
  '/persona-5-phantom-x',
  '/arknights-endfield',
  '/neverness-to-everness',
  '/chaos-zero-nightmare',
  '/silver-palace',
];

for (const path of ROSTER_PATHS) {
  test(`${path} shows no Grind Brief signed out`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('.view-btn').first()).toBeVisible();
    await expect(page.locator('.grind-brief')).toHaveCount(0);
  });
}

test('a collection tracker shows no Grind Brief', async ({ page }) => {
  await page.goto('/digimon');
  await expect(page.locator('.view-btn').first()).toBeVisible();
  await expect(page.locator('.grind-brief')).toHaveCount(0);
});

const FACE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44"><rect width="44" height="44" fill="%23555"/></svg>',
)}`;

const row = (name: string, tier: string, tierClass: string, chips: string[]) => `
  <li>
    <button type="button" class="priority-row grind-brief-row">
      <img class="priority-face" src="${FACE}" alt="">
      <span class="priority-main">
        <span class="grind-brief-heading">
          <span class="priority-name">${name}</span>
          <span class="grind-brief-tier ${tierClass}">${tier}</span>
        </span>
        <span class="priority-gaps">
          ${chips.map((c) => `<span class="stat-chip">${c}</span>`).join('')}
        </span>
      </span>
    </button>
  </li>`;

const BRIEF = `
  <section class="grind-brief" aria-labelledby="grind-brief-title">
    <div class="grind-brief-header">
      <h2 id="grind-brief-title" class="grind-brief-title">Grind Next</h2>
      <button type="button" class="grind-brief-more">All priorities</button>
    </div>
    <ol class="grind-brief-list">
      ${row('Acheron', 'S+', 'tier-banner-Splus', ['Lv 70/80', 'Traces'])}
      ${row('Aglaea', 'S+', 'tier-banner-Splus', ['Relics B'])}
      ${row('Robin', 'S', 'tier-banner-S', ['Cone Lv 60/80', 'Relics C'])}
    </ol>
  </section>`;

async function mountProbe(page: Page) {
  await page.goto('/honkai-star-rail');
  await page.waitForSelector('h1');
  await page.evaluate((brief) => {
    const grid = document.querySelector('.roster-grid')!;
    grid.innerHTML = '<div data-probe="card" style="height: 200px"></div>';
    grid.insertAdjacentHTML('beforebegin', brief);
  }, BRIEF);
}

const boxes = (page: Page) =>
  page.locator('.grind-brief-row').evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { top: Math.round(r.top), left: Math.round(r.left), bottom: Math.round(r.bottom) };
    }),
  );

test('the brief sits above the roster grid as one line of three on desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await mountProbe(page);

  const rows = await boxes(page);
  expect(rows).toHaveLength(3);
  // Three across: one shared top, strictly increasing lefts.
  expect(new Set(rows.map((r) => r.top)).size).toBe(1);
  expect(rows[0].left).toBeLessThan(rows[1].left);
  expect(rows[1].left).toBeLessThan(rows[2].left);

  const gridTop = await page
    .locator('.roster-grid')
    .evaluate((el) => Math.round(el.getBoundingClientRect().top));
  expect(gridTop).toBeGreaterThan(rows[0].bottom);
});

test('the brief stacks without horizontal overflow on a phone', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await mountProbe(page);

  const rows = await boxes(page);
  expect(rows[0].top).toBeLessThan(rows[1].top);
  expect(rows[1].top).toBeLessThan(rows[2].top);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
