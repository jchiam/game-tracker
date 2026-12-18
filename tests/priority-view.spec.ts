import { test, expect } from '@playwright/test';

// Priority view tab contract (shared-build-priority: "Priority view available
// on roster-modality games"). The roster is auth-gated and the suite runs
// signed out, so this covers what a signed-out browser can reach: the tab is
// there on every roster game, opens the view's sign-in prompt in place of the
// grid, and is absent on collection trackers. Row content, ordering, and row
// activation are covered by the unit tests, which can supply parties.

const ROSTER_GAMES = [
  { path: '/honkai-star-rail', partyTab: 'Parties' },
  { path: '/zenless-zone-zero', partyTab: 'Parties' },
  { path: '/reverse-1999', partyTab: 'Lineups' },
  { path: '/persona-5-phantom-x', partyTab: 'Parties' },
  { path: '/arknights-endfield', partyTab: 'Squads' },
  { path: '/neverness-to-everness', partyTab: 'Lineups' },
  { path: '/chaos-zero-nightmare', partyTab: 'Parties' },
  { path: '/silver-palace', partyTab: 'Parties' },
];

for (const { path, partyTab } of ROSTER_GAMES) {
  test(`${path} offers Priority as the third tab`, async ({ page }) => {
    await page.goto(path);
    await expect(page.locator('.view-btn')).toHaveText(['Roster', partyTab, 'Priority']);
  });
}

test('the Priority tab replaces the grid and returns to the roster', async ({ page }) => {
  await page.goto('/honkai-star-rail');
  const priority = page.getByRole('button', { name: 'Priority' });
  await priority.click();
  await expect(priority).toHaveClass(/active/);
  await expect(page.locator('.roster-grid')).toHaveCount(0);
  await expect(
    page.getByRole('main').getByRole('button', { name: /sign in with google/i }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'Roster', exact: true }).click();
  await expect(page.locator('.roster-grid')).toBeVisible();
});

test('a collection tracker has no Priority tab', async ({ page }) => {
  await page.goto('/digimon');
  await expect(page.locator('.view-btn')).toHaveText(['Roster', 'Completion']);
});
