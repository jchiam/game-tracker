import { test, expect, type Page } from '@playwright/test';

// Compact roster contract (shared-compact-roster). The suite runs signed out,
// so the roster grid shows the sign-in gate on every game. This file checks
// what a signed-out browser can reach plus the real CSS cascade, which jsdom
// cannot: a probe injects the markup RosterTile and the card sheet render into
// a game route whose chunk ships RosterPageLayout.css, RosterTile.css, and
// Modal.css. Tile content, tile → sheet activation, Escape, and the open-
// entity behaviour are covered by the unit tests, which supply a session.

const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1024, height: 900 };

const FACE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="%23555"/></svg>',
)}`;

const tile = (name: string) => `
  <button type="button" class="roster-tile has-temper-edge" style="--temper: #4ab" aria-label="${name}">
    <span class="roster-tile-portrait"><img src="${FACE}" alt=""><span class="roster-tile-grade grade-b"><span class="roster-tile-grade-label">Gear</span> B</span></span>
    <span class="roster-tile-name">${name}</span>
    <span class="roster-tile-meta"><span class="roster-tile-level">Lv80</span><span>74%</span></span>
    <span class="roster-tile-ladder"><span class="roster-tile-ladder-text">Inner Mindscape</span></span>
  </button>`;

const NAMES = ['Acheron', 'Aglaea', 'Robin', 'Sunday', 'Kafka', 'Castorice'];

async function mountTiles(page: Page, compact: boolean) {
  await page.goto('/honkai-star-rail');
  await page.waitForSelector('.roster-grid');
  await page.evaluate(
    ({ html, compact }) => {
      const grid = document.querySelector('.roster-grid')!;
      grid.classList.toggle('is-compact', compact);
      grid.innerHTML = html;
    },
    { html: NAMES.map(tile).join(''), compact },
  );
}

const tileBoxes = (page: Page) =>
  page.locator('.roster-tile').evaluateAll((els) =>
    els.map((el) => {
      const r = el.getBoundingClientRect();
      return { x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width) };
    }),
  );

test('signed out at phone width shows the sign-in gate and no tile', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/honkai-star-rail');
  await expect(page.locator('.view-btn').first()).toBeVisible();
  await expect(page.locator('.roster-tile')).toHaveCount(0);
});

test('the compact grid lays tiles out in three equal columns at phone width', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await mountTiles(page, true);
  const boxes = await tileBoxes(page);
  expect(new Set(boxes.map((b) => b.x)).size).toBe(3);
  expect(new Set(boxes.map((b) => b.y)).size).toBe(2);
  const widths = boxes.map((b) => b.width);
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);
  expect(widths[0]).toBeLessThan(140);
});

test('a long ladder label truncates inside its tile', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await mountTiles(page, true);
  const overflow = await page
    .locator('.roster-tile')
    .first()
    .evaluate((el) => el.scrollWidth - el.clientWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test('the gear grade is fully visible on the narrowest tile', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: PHONE.height });
  await mountTiles(page, true);
  const fit = await page
    .locator('.roster-tile')
    .first()
    .evaluate((el: HTMLElement) => {
      el.style.width = '85px';
      const grade = el.querySelector<HTMLElement>('.roster-tile-grade')!;
      const portrait = el.querySelector('.roster-tile-portrait')!.getBoundingClientRect();
      const box = grade.getBoundingClientRect();
      return {
        left: box.left - portrait.left,
        right: portrait.right - box.right,
        oneLine: grade.getClientRects().length === 1 && box.height < 24,
        text: grade.innerText,
      };
    });
  expect(fit.left).toBeGreaterThanOrEqual(0);
  expect(fit.right).toBeGreaterThanOrEqual(0);
  expect(fit.oneLine).toBe(true);
  expect(fit.text).toBe('Gear B');
});

test('without the compact class the grid keeps its card columns', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await mountTiles(page, false);
  const boxes = await tileBoxes(page);
  expect(boxes[0].width).toBeGreaterThanOrEqual(280);
});

test('the card sheet is anchored to the bottom edge at full width', async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto('/honkai-star-rail');
  await page.waitForSelector('.roster-grid');
  await page.evaluate(() => {
    document.body.insertAdjacentHTML(
      'beforeend',
      `<div class="modal-overlay is-sheet">
        <div class="modal-content is-sheet card-sheet" role="dialog" aria-label="Acheron">
          <div class="modal-header"><h2>Acheron</h2><button class="close-btn">✕</button></div>
          <div class="modal-body card-sheet-body"><div style="height: 2000px">card</div></div>
        </div>
      </div>`,
    );
  });
  const sheet = page.getByRole('dialog', { name: 'Acheron' });
  await expect(sheet).toBeVisible();
  // Let the entrance animation settle before measuring.
  await page.waitForTimeout(500);
  const box = (await sheet.boundingBox())!;
  expect(Math.round(box.x)).toBe(0);
  expect(Math.round(box.width)).toBe(PHONE.width);
  expect(Math.round(box.y + box.height)).toBe(PHONE.height);
  expect(box.height).toBeLessThanOrEqual(PHONE.height * 0.9 + 1);
  // The body scrolls inside the capped sheet.
  const scrolls = await page
    .locator('.card-sheet-body')
    .evaluate((el) => el.scrollHeight > el.clientHeight);
  expect(scrolls).toBe(true);
  // The settled sheet keeps no transform (no containing block for nested modals).
  const transform = await sheet.evaluate((el) => getComputedStyle(el).transform);
  expect(transform).toBe('none');
});

// Card sheet portrait framing (shared-compact-roster): the in-sheet header
// keeps a 4:3 ratio at any phone width, so close-up portraits keep the face in
// frame. The HSR route ships CharacterCard.css, which once leaked a bare 200px
// phone header height onto every game's card.
const header = (inSheet: boolean) => `
  <div class="game-card${inSheet ? ' is-editing in-sheet' : ''}">
    <div class="game-card-header"><img class="game-card-image" src="${FACE}" alt=""></div>
    <div class="game-card-body">body</div>
  </div>`;

const headerSize = (page: Page, scope: string) =>
  page
    .locator(`${scope} .game-card-header`)
    .evaluate((el: HTMLElement) => ({ width: el.offsetWidth, height: el.offsetHeight }));

for (const width of [360, 390, 430]) {
  test(`the card sheet header keeps a 4:3 ratio at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: PHONE.height });
    await page.goto('/honkai-star-rail');
    await page.waitForSelector('.roster-grid');
    await page.evaluate((html) => {
      document.body.insertAdjacentHTML(
        'beforeend',
        `<div class="modal-overlay is-sheet">
        <div class="modal-content is-sheet card-sheet" role="dialog" aria-label="Acheron">
          <div class="modal-body card-sheet-body">${html}</div>
        </div>
      </div>`,
      );
    }, header(true));
    const box = await headerSize(page, '.card-sheet-body');
    expect(box.width).toBeGreaterThan(width - 10);
    expect(Math.abs(box.height - box.width * 0.75)).toBeLessThanOrEqual(1);
  });
}

test('a grid card header outside the sheet keeps its fixed height', async ({ page }) => {
  await page.setViewportSize(DESKTOP);
  await page.goto('/honkai-star-rail');
  await page.waitForSelector('.roster-grid');
  await page.evaluate((html) => {
    document.querySelector('.roster-grid')!.innerHTML = html;
  }, header(false));
  const { height } = await headerSize(page, '.roster-grid');
  expect(height).toBe(250);
});
