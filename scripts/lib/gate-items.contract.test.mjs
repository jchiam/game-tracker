// Contract: every game's gate item tables agree — the update script uploads each
// icon to the path the app requests, under the name the app shows as alt text.
// Adding a game with a rare-item gate adds one row here (gate-item-icons spec).
import { describe, it, expect } from 'vitest';
import { itemIconPath } from './item-icons.mjs';
import * as p5x from './p5x-items.mjs';
import * as zzz from './zzz-items.mjs';
import { GATE_ITEMS as P5X_APP } from '@/pages/persona-5-phantom-x/gateItems';
import { GATE_ITEMS as ZZZ_APP } from '@/pages/zenless-zone-zero/gateItems';

const GAMES = [
  { script: p5x, app: P5X_APP },
  { script: zzz, app: ZZZ_APP },
];

describe.each(GAMES.map((g) => [g.script.GAME, g]))('%s gate items', (_game, { script, app }) => {
  it('names and paths match between the script and the app', () => {
    expect(Object.values(app).map((i) => [i.name, i.imageUrl])).toEqual(
      script.GATE_ITEMS.map((i) => [i.name, itemIconPath(script.GAME, i.id)]),
    );
  });

  it('declares kebab-case ids and https sources', () => {
    for (const item of script.GATE_ITEMS) {
      expect(item.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(item.source).toMatch(/^https:\/\//);
    }
  });
});
