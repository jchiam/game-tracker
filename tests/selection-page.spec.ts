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
