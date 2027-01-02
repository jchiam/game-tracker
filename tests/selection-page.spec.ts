import { test, expect } from '@playwright/test';

test.describe('Selection Page UI and Behavior', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should show the brand title link in the navbar', async ({ page }) => {
    const brand = page.locator('a.nav-brand');
    await expect(brand).toBeVisible();
    await expect(brand).toContainText('The JonZone Tracker');
    await expect(brand).toHaveAttribute('href', '/');
  });

  test('should display all nine tracker cards', async ({ page }) => {
    const hsrCard = page.locator('.selection-card', { hasText: 'Honkai Star Rail' });
    const r1999Card = page.locator('.selection-card', { hasText: 'Reverse: 1999' });
    const n2eCard = page.locator('.selection-card', { hasText: 'Neverness to Everness' });
    const endfieldCard = page.locator('.selection-card', { hasText: 'Arknights: Endfield' });
    const p5xCard = page.locator('.selection-card', { hasText: 'Persona 5: The Phantom X' });
    const zzzCard = page.locator('.selection-card', { hasText: 'Zenless Zone Zero' });
    const cznCard = page.locator('.selection-card', { hasText: 'Chaos Zero Nightmare' });
    const spCard = page.locator('.selection-card', { hasText: 'Silver Palace' });
    const dgmCard = page.locator('.selection-card', { hasText: 'Digimon Virtual Pets' });

    await expect(hsrCard).toBeVisible();
    await expect(r1999Card).toBeVisible();
    await expect(n2eCard).toBeVisible();
    await expect(endfieldCard).toBeVisible();
    await expect(p5xCard).toBeVisible();
    await expect(zzzCard).toBeVisible();
    await expect(cznCard).toBeVisible();
    await expect(spCard).toBeVisible();
    await expect(dgmCard).toBeVisible();
  });

  test('should show "Requires Login" badge on game cards', async ({ page }) => {
    const loginBadges = page.locator('.requires-login-badge');
    await expect(loginBadges).toHaveCount(9);
    await expect(loginBadges.first()).toContainText('Requires Login');
  });

  test('should have correct developer tags', async ({ page }) => {
    // HSR and ZZZ are both HoYoverse titles, so the tag appears twice.
    const hoyoverseTags = page.locator('.game-tag-badge', { hasText: 'HoYoverse' });
    const bluepochTag = page.locator('.game-tag-badge', { hasText: 'Bluepoch' });
    const hypergryphTag = page.locator('.game-tag-badge', { hasText: 'Hypergryph' });
    const bandaiTag = page.locator('.game-tag-badge', { hasText: 'Bandai' });

    await expect(hoyoverseTags).toHaveCount(2);
    await expect(bluepochTag).toBeVisible();
    await expect(hypergryphTag).toBeVisible();
    await expect(bandaiTag).toBeVisible();
  });

  test('should show character images in cards', async ({ page }) => {
    const images = page.locator('.game-character-image');
    await expect(images).toHaveCount(9);

    // Registry display order — see the GAMES doc comment in src/lib/games.ts.
    const hsrImage = images.nth(0);
    const zzzImage = images.nth(1);
    const r1999Image = images.nth(2);
    const p5xImage = images.nth(3);
    const endfieldImage = images.nth(4);
    const n2eImage = images.nth(5);
    const cznImage = images.nth(6);
    const spImage = images.nth(7);
    const dgmImage = images.nth(8);

    await expect(hsrImage).toHaveAttribute(
      'src',
      /\/assets\/honkai-star-rail\/selection-cover\.webp/,
    );
    await expect(r1999Image).toHaveAttribute(
      'src',
      /\/assets\/reverse-1999\/selection-cover\.webp/,
    );
    await expect(n2eImage).toHaveAttribute(
      'src',
      /\/assets\/neverness-to-everness\/selection-cover\.webp/,
    );
    await expect(endfieldImage).toHaveAttribute(
      'src',
      /\/assets\/arknights-endfield\/selection-cover\.webp/,
    );
    await expect(p5xImage).toHaveAttribute(
      'src',
      /\/assets\/persona-5-phantom-x\/selection-cover\.webp/,
    );
    await expect(zzzImage).toHaveAttribute(
      'src',
      /\/assets\/zenless-zone-zero\/selection-cover\.webp/,
    );
    await expect(cznImage).toHaveAttribute(
      'src',
      /\/assets\/chaos-zero-nightmare\/selection-cover\.webp/,
    );
    await expect(spImage).toHaveAttribute('src', /\/assets\/silver-palace\/selection-cover\.webp/);
    await expect(dgmImage).toHaveAttribute('src', /\/assets\/digimon\/selection-cover\.webp/);
  });
});

// Compact selection grid (`selection-page-layout`). The suite runs signed out,
// so the sign-in hint adds height that a signed-in user does not see.
test.describe('Selection page at phone width', () => {
  const ROSTER_GAMES = 8;

  test.beforeEach(async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expect(page.locator('.selection-card')).toHaveCount(ROSTER_GAMES + 1);
  });

  test('arranges games as three equal columns in every section', async ({ page }) => {
    const boxes = await page
      .locator('.selection-card')
      .evaluateAll((cards) => cards.map((card) => card.getBoundingClientRect().toJSON()));
    expect(new Set(boxes.slice(0, 3).map((b) => Math.round(b.top))).size).toBe(1);
    expect(boxes[3].top).toBeGreaterThan(boxes[0].top);
    // The last card is alone in the Collections section and keeps the tile width.
    for (const box of boxes) expect(Math.abs(box.width - boxes[0].width)).toBeLessThan(1);
  });

  test('fits every roster game on the first screen', async ({ page }) => {
    const roster = page.locator('.selection-section').first().locator('.selection-card');
    await expect(roster).toHaveCount(ROSTER_GAMES);
    const bottoms = await roster.evaluateAll((cards) =>
      cards.map((card) => card.getBoundingClientRect().bottom),
    );
    expect(Math.max(...bottoms)).toBeLessThanOrEqual(844);
  });

  test('shows only the cover and name on a tile, without an entrance animation', async ({
    page,
  }) => {
    const tile = page.locator('.selection-card').first();
    await expect(tile.locator('.game-character-image')).toBeVisible();
    await expect(tile.locator('.game-name')).toBeVisible();
    await expect(tile.locator('.game-tag-badge')).toBeHidden();
    await expect(tile.locator('.game-description')).toBeHidden();
    await expect(tile.locator('.requires-login-badge')).toBeHidden();
    await expect(tile).toHaveCSS('animation-name', 'none');
  });

  test('covers fill the cover area for every game', async ({ page }) => {
    for (const image of await page.locator('.game-character-image').all()) {
      await expect(image).toHaveCSS('object-fit', 'cover');
    }
  });

  test('drops the subtitles and shows one sign-in hint', async ({ page }) => {
    await expect(page.locator('.selection-title')).toBeVisible();
    await expect(page.locator('.selection-section-title').first()).toBeVisible();
    await expect(page.locator('.selection-subtitle')).toBeHidden();
    await expect(page.locator('.selection-section-subtitle').first()).toBeHidden();
    await expect(page.locator('.selection-signin-hint')).toBeVisible();
  });

  test('fits a 360px viewport with every name fully visible', async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 740 });
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(0);

    const clipped = await page.locator('.selection-card').evaluateAll((cards) =>
      cards
        .filter((card) => {
          const range = document.createRange();
          range.selectNodeContents(card.querySelector('.game-name')!);
          const text = range.getBoundingClientRect();
          const box = card.getBoundingClientRect();
          return text.left < box.left || text.right > box.right || text.bottom > box.bottom;
        })
        .map((card) => card.textContent),
    );
    expect(clipped).toEqual([]);
  });

  test('switches to full cards just above the breakpoint', async ({ page }) => {
    const description = page.locator('.game-description').first();
    await page.setViewportSize({ width: 640, height: 844 });
    await expect(description).toBeHidden();
    await page.setViewportSize({ width: 641, height: 844 });
    await expect(description).toBeVisible();
    await expect(page.locator('.selection-content')).toHaveCSS('padding', '32px');
  });

  test('keeps the full desktop page', async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 900 });
    await expect(page.locator('.selection-signin-hint')).toBeHidden();
    await expect(page.locator('.requires-login-badge').first()).toBeVisible();
    await expect(page.locator('.selection-subtitle')).toBeVisible();
    await expect(page.locator('.selection-section-subtitle').first()).toBeVisible();
    await expect(page.locator('.selection-card').first()).toHaveCSS('animation-name', 'fade-in-up');
    await expect(page.locator('.selection-content')).toHaveCSS('padding', '32px');
  });
});

test.describe('Selection grid above phone width', () => {
  for (const { width, columns } of [
    { width: 700, columns: 1 },
    { width: 900, columns: 2 },
    { width: 1280, columns: 3 },
    { width: 2560, columns: 3 },
  ]) {
    test(`renders ${columns} column(s) at ${width}px, with a lone card at card width`, async ({
      page,
    }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const sections = page.locator('.selection-section');
      await expect(sections).toHaveCount(2);

      const offsets = await sections
        .first()
        .locator('.selection-card')
        .evaluateAll((cards) => cards.map((card) => (card as HTMLElement).offsetLeft));
      expect(new Set(offsets).size).toBe(columns);

      const cardWidth = (section: number) =>
        sections
          .nth(section)
          .locator('.selection-card')
          .first()
          .evaluate((card) => (card as HTMLElement).offsetWidth);
      expect(Math.abs((await cardWidth(0)) - (await cardWidth(1)))).toBeLessThanOrEqual(1);
    });
  }
});
