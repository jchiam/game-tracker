import { describe, it, expect } from 'vitest';
import { buildPriority, flagGap, levelGap, scoreGap, type GapRule } from '@/utils/buildPriority';
import type { Party } from '@/types';

interface Unit {
  id: string;
  name: string;
  isFavorited: boolean;
  level: number;
  skills: boolean;
  weapon: boolean;
}

const unit = (id: string, over: Partial<Unit> = {}): Unit => ({
  id,
  name: id,
  isFavorited: false,
  level: 80,
  skills: true,
  weapon: true,
  ...over,
});

const party = (name: string, tier: string | null, ids: string[], over: Partial<Party> = {}) =>
  ({
    id: name,
    profileId: 'p',
    name,
    notes: null,
    tier,
    members: ids.map((entityId, slotIndex) => ({ entityId, slotIndex })),
    createdAt: '',
    ...over,
  }) satisfies Party;

const rules: GapRule<Unit>[] = [
  levelGap('level', 'Lv', (u) => u.level, 80),
  flagGap('skills', 'Skills', (u) => u.skills),
  flagGap('weapon', 'Weapon', (u) => u.weapon),
];

const ids = (groups: ReturnType<typeof buildPriority<Unit>>) =>
  groups.map((g) => [g.tier, g.rows.map((r) => r.entity.id)]);

describe('buildPriority', () => {
  it('gives an entity the best tier of its parties', () => {
    const groups = buildPriority(
      [party('A team', 'A', ['x']), party('Top', 'S+', ['x'])],
      [unit('x', { level: 70 })],
      rules,
    );
    expect(ids(groups)).toEqual([['S+', ['x']]]);
  });

  it('ranks an untiered party below B', () => {
    const groups = buildPriority(
      [party('Loose', null, ['u']), party('Bench', 'B', ['b'])],
      [unit('u', { level: 1 }), unit('b', { level: 1 })],
      rules,
    );
    expect(ids(groups)).toEqual([
      ['B', ['b']],
      [null, ['u']],
    ]);
  });

  it('treats an unknown tier value as untiered', () => {
    const groups = buildPriority([party('Odd', 'Z', ['x'])], [unit('x', { level: 1 })], rules);
    expect(groups[0].tier).toBeNull();
  });

  it('omits an entity that is in no party', () => {
    expect(buildPriority([party('P', 'S', ['x'])], [unit('y', { level: 1 })], rules)).toEqual([]);
  });

  it('ignores a party member that is no longer tracked', () => {
    const groups = buildPriority(
      [party('P', 'S', ['gone', 'x'])],
      [unit('x', { level: 1 })],
      rules,
    );
    expect(ids(groups)).toEqual([['S', ['x']]]);
  });

  it('never counts a companion pick as a member', () => {
    const groups = buildPriority(
      [party('P', 'S', ['x'], { companionId: 'y' })],
      [unit('x', { level: 1 }), unit('y', { level: 1 })],
      rules,
    );
    expect(ids(groups)).toEqual([['S', ['x']]]);
  });

  it('hides a finished entity and omits a tier group left empty', () => {
    const groups = buildPriority(
      [party('Done', 'S', ['done']), party('Todo', 'A', ['todo'])],
      [unit('done'), unit('todo', { skills: false })],
      rules,
    );
    expect(ids(groups)).toEqual([['A', ['todo']]]);
  });

  it('puts tier ahead of gap count', () => {
    const groups = buildPriority(
      [party('Top', 'S+', ['many']), party('Mid', 'A', ['one'])],
      [unit('one', { skills: false }), unit('many', { level: 1, skills: false, weapon: false })],
      rules,
    );
    expect(ids(groups)).toEqual([
      ['S+', ['many']],
      ['A', ['one']],
    ]);
  });

  it('orders a tier by fewest gaps, then favorites, then name', () => {
    const groups = buildPriority(
      [party('P', 'S', ['three', 'zed', 'amy', 'fav'])],
      [
        unit('three', { level: 1, skills: false, weapon: false }),
        unit('zed', { level: 1 }),
        unit('amy', { level: 1 }),
        unit('fav', { level: 1, isFavorited: true }),
      ],
      rules,
    );
    expect(ids(groups)).toEqual([['S', ['fav', 'amy', 'zed', 'three']]]);
  });

  it('numbers rows continuously across tier groups', () => {
    const groups = buildPriority(
      [party('Top', 'S+', ['a', 'b']), party('Low', 'B', ['c'])],
      [unit('a', { level: 1 }), unit('b', { level: 1 }), unit('c', { level: 1 })],
      rules,
    );
    expect(groups.flatMap((g) => g.rows.map((r) => r.rank))).toEqual([1, 2, 3]);
  });

  it('names only the parties that gave the best tier', () => {
    const groups = buildPriority(
      [party('S one', 'S', ['x']), party('Bench', 'B', ['x']), party('S two', 'S', ['x'])],
      [unit('x', { level: 1 })],
      rules,
    );
    expect(groups[0].rows[0].parties).toEqual(['S one', 'S two']);
  });

  it('lists open gaps in rule order with current-value labels', () => {
    const groups = buildPriority(
      [party('P', 'S', ['x'])],
      [unit('x', { level: 70, weapon: false })],
      rules,
    );
    expect(groups[0].rows[0].gaps).toEqual([
      { id: 'level', label: 'Lv 70/80' },
      { id: 'weapon', label: 'Weapon' },
    ]);
  });

  it('carries a rule icon onto its gap', () => {
    const icon = { src: '/gate.webp', alt: '' };
    const gated: GapRule<Unit>[] = [
      { ...flagGap<Unit>('skills', 'Skills', (u) => u.skills), icon: () => icon },
      { ...flagGap<Unit>('weapon', 'Weapon', (u) => u.weapon), icon: () => undefined },
    ];
    const groups = buildPriority(
      [party('P', 'S', ['x'])],
      [unit('x', { skills: false, weapon: false })],
      gated,
    );
    expect(groups[0].rows[0].gaps[0].icon).toBe(icon);
    expect(groups[0].rows[0].gaps[1]).not.toHaveProperty('icon');
  });
});

describe('scoreGap', () => {
  const rule = scoreGap<{ score: number }>('score', 'Relics', (e) => e.score);

  it('is open below the top grade and labelled with the current grade', () => {
    expect(rule.isOpen({ score: 75 })).toBe(true);
    expect(rule.label({ score: 75 })).toBe('Relics A');
    expect(rule.isOpen({ score: 10 })).toBe(true);
  });

  it('closes at the top grade', () => {
    expect(rule.isOpen({ score: 90 })).toBe(false);
  });

  it('is closed when no score can be computed', () => {
    expect(rule.isOpen({ score: -1 })).toBe(false);
  });
});

describe('levelGap', () => {
  it('reads a per-entity cap and skips entities it does not apply to', () => {
    const rule = levelGap<Unit>(
      'level',
      'Lv',
      (u) => u.level,
      (u) => (u.skills ? 90 : 80),
      (u) => u.weapon,
    );
    expect(rule.isOpen(unit('x', { level: 80 }))).toBe(true);
    expect(rule.label(unit('x', { level: 80 }))).toBe('Lv 80/90');
    expect(rule.isOpen(unit('x', { level: 80, skills: false }))).toBe(false);
    expect(rule.isOpen(unit('x', { level: 1, weapon: false }))).toBe(false);
  });
});
