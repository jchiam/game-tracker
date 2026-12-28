import { describe, it, expect, afterEach, vi } from 'vitest';

// The pass grade is a setting: tests move it to prove the rule follows it.
const threshold = vi.hoisted(() => ({ passGrade: 'A' }));
vi.mock('@/config/thresholds', () => ({
  get EQUIPMENT_SCORE_PASS_GRADE() {
    return threshold.passGrade;
  },
}));

import {
  buildGrindBrief,
  buildPriority,
  equipGap,
  flagGap,
  isEquipGap,
  levelGap,
  resolveGlance,
  scoreGap,
  type GapRule,
} from '@/utils/buildPriority';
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
      { id: 'level', label: 'Lv 70/80', kind: 'finite' },
      { id: 'weapon', label: 'Weapon', kind: 'finite' },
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

  afterEach(() => {
    threshold.passGrade = 'A';
  });

  it('is open below the pass grade and labelled with the current grade', () => {
    expect(rule.isOpen({ score: 69.9 })).toBe(true);
    expect(rule.label({ score: 60 })).toBe('Relics B');
    expect(rule.isOpen({ score: 40 })).toBe(true);
    expect(rule.isOpen({ score: 10 })).toBe(true);
  });

  it('closes at the pass grade, from its lowest score, and at any better grade', () => {
    expect(rule.isOpen({ score: 70 })).toBe(false);
    expect(rule.isOpen({ score: 75 })).toBe(false);
    expect(rule.isOpen({ score: 90 })).toBe(false);
    // The label still reads the current grade for a passing score.
    expect(rule.label({ score: 75 })).toBe('Relics A');
  });

  it('follows the configured pass grade, not the letter A', () => {
    threshold.passGrade = 'S';
    expect(rule.isOpen({ score: 75 })).toBe(true);
    expect(rule.isOpen({ score: 90 })).toBe(false);

    threshold.passGrade = 'B';
    expect(rule.isOpen({ score: 50 })).toBe(false);
    expect(rule.isOpen({ score: 49 })).toBe(true);
  });

  it('drops a passing score from the priority list when nothing else is open', () => {
    const scored: GapRule<Unit & { score: number }>[] = [
      levelGap('level', 'Lv', (u) => u.level, 80),
      scoreGap('relics', 'Relics', (u) => u.score),
    ];
    const groups = buildPriority(
      [party('P', 'S', ['pass', 'fail'])],
      [
        { ...unit('pass'), score: 75 },
        { ...unit('fail'), score: 60 },
      ],
      scored,
    );
    expect(ids(groups)).toEqual([['S', ['fail']]]);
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

describe('gap kind', () => {
  const icon = { src: '/gate.webp', alt: '' };
  const kinds = (kindRules: GapRule<Unit>[], entity: Unit) =>
    buildPriority([party('P', 'S', [entity.id])], [entity], kindRules)[0].rows[0].gaps.map(
      (g) => g.kind,
    );

  it('resolves finite when a rule declares neither kind nor icon', () => {
    expect(kinds(rules, unit('x', { level: 1, skills: false }))).toEqual(['finite', 'finite']);
  });

  it('resolves blocked while the rule returns a gate icon, per entity', () => {
    const gated: GapRule<Unit>[] = [
      {
        ...flagGap<Unit>('skills', 'Skills', (u) => u.skills),
        icon: (u) => (u.level === 80 ? icon : undefined),
      },
    ];
    expect(kinds(gated, unit('x', { skills: false }))).toEqual(['blocked']);
    expect(kinds(gated, unit('x', { skills: false, level: 70 }))).toEqual(['finite']);
  });

  it('lets a declared kind win over the icon default', () => {
    const declared: GapRule<Unit>[] = [
      {
        ...flagGap<Unit>('skills', 'Skills', (u) => u.skills),
        icon: () => icon,
        kind: () => 'rng',
      },
    ];
    expect(kinds(declared, unit('x', { skills: false }))).toEqual(['rng']);
  });

  it('comes from the helper: level and flag finite, score rng, equip blocked', () => {
    const u = unit('x');
    expect(levelGap<Unit>('l', 'Lv', (e) => e.level, 80).kind).toBeUndefined();
    expect(flagGap<Unit>('f', 'Skills', (e) => e.skills).kind).toBeUndefined();
    expect(scoreGap<Unit>('s', 'Relics', () => 10).kind?.(u)).toBe('rng');
    expect(equipGap<Unit>('e', 'No Weapon', (e) => e.weapon).kind?.(u)).toBe('blocked');
  });
});

describe('equipGap', () => {
  const rule = equipGap<Unit>('weapon', 'No Weapon', (u) => u.weapon);

  it('is open while nothing is equipped, with a fixed label', () => {
    expect(rule.isOpen(unit('x', { weapon: false }))).toBe(true);
    expect(rule.label(unit('x', { weapon: false }))).toBe('No Weapon');
    expect(rule.isOpen(unit('x'))).toBe(false);
  });

  it('is recognised as an equipment-presence rule; other helpers are not', () => {
    expect(isEquipGap(rule)).toBe(true);
    expect(isEquipGap(flagGap<Unit>('skills', 'Skills', (u) => u.skills))).toBe(false);
    expect(isEquipGap(levelGap<Unit>('level', 'Lv', (u) => u.level, 80))).toBe(false);
  });
});

describe('resolveGlance', () => {
  const gate = { src: '/gate.webp', alt: 'Gate item' };
  const glanceRules: GapRule<Unit>[] = [
    ...rules,
    {
      id: 'gated',
      isOpen: (u) => !u.skills,
      label: () => 'Skills gated',
      icon: () => gate,
    },
    levelGap(
      'euphoria',
      'Euphoria',
      (u) => u.level,
      90,
      (u) => u.isFavorited,
    ),
  ];

  it('returns the first open rule in glance order with its chip label', () => {
    expect(resolveGlance(unit('x', { skills: false }), glanceRules, ['skills', 'weapon'])).toEqual({
      kind: 'ladder',
      id: 'skills',
      label: 'Skills',
    });
  });

  it('follows glance order, not rule declaration order', () => {
    const u = unit('x', { skills: false, weapon: false });
    expect(resolveGlance(u, glanceRules, ['weapon', 'skills'])).toMatchObject({ id: 'weapon' });
    expect(resolveGlance(u, glanceRules, ['skills', 'weapon'])).toMatchObject({ id: 'skills' });
  });

  it('moves to the next ladder once an earlier one closes', () => {
    expect(resolveGlance(unit('x', { weapon: false }), glanceRules, ['skills', 'weapon'])).toEqual({
      kind: 'ladder',
      id: 'weapon',
      label: 'Weapon',
    });
  });

  it('skips a rule that does not apply to the entity', () => {
    // Euphoria applies only to favorited units here; this one is not favorited.
    expect(
      resolveGlance(unit('x', { weapon: false }), glanceRules, ['euphoria', 'weapon']),
    ).toEqual({ kind: 'ladder', id: 'weapon', label: 'Weapon' });
  });

  it('passes the gate item icon through', () => {
    expect(resolveGlance(unit('x', { skills: false }), glanceRules, ['gated'])).toEqual({
      kind: 'ladder',
      id: 'gated',
      label: 'Skills gated',
      icon: gate,
    });
  });

  it('falls back to the first open rule when every ladder in the order is closed', () => {
    expect(
      resolveGlance(unit('x', { level: 70 }), glanceRules, ['skills', 'weapon']),
    ).toMatchObject({ kind: 'ladder', id: 'level' });
  });

  it('reports built only when no rule at all is open', () => {
    expect(resolveGlance(unit('x'), glanceRules, ['skills', 'weapon'])).toEqual({ kind: 'built' });
  });

  it('skips an id that names no rule', () => {
    expect(resolveGlance(unit('x', { weapon: false }), glanceRules, ['missing', 'weapon'])).toEqual(
      { kind: 'ladder', id: 'weapon', label: 'Weapon' },
    );
  });
});

describe('buildGrindBrief', () => {
  interface Hero extends Unit {
    score: number;
  }
  const hero = (id: string, over: Partial<Hero> = {}): Hero => ({
    ...unit(id),
    score: 95,
    ...over,
  });
  const briefRules: GapRule<Hero>[] = [
    levelGap('level', 'Lv', (h) => h.level, 80),
    flagGap('skills', 'Skills', (h) => h.skills),
    equipGap('weapon', 'No Weapon', (h) => h.weapon),
    scoreGap('relics', 'Relics', (h) => h.score),
  ];
  const brief = (parties: Party[], heroes: Hero[], limit?: number) =>
    buildGrindBrief(buildPriority(parties, heroes, briefRules), limit);
  const names = (rows: ReturnType<typeof brief>) => rows.map((r) => r.entity.id);

  it('drops an entity whose open gaps are all blocked, which the priority list keeps', () => {
    const parties = [party('P', 'S+', ['bare', 'low'])];
    const heroes = [hero('bare', { weapon: false }), hero('low', { level: 70 })];
    expect(names(brief(parties, heroes))).toEqual(['low']);
    expect(buildPriority(parties, heroes, briefRules)[0].rows.map((r) => r.entity.id)).toEqual([
      'bare',
      'low',
    ]);
  });

  it('omits an entity with farmable gaps that is in no party', () => {
    const rows = brief(
      [party('P', 'S', ['in'])],
      [hero('in', { level: 70 }), hero('out', { level: 1, score: 10 })],
    );
    expect(names(rows)).toEqual(['in']);
  });

  it('keeps only farmable gaps on a row, in rule order', () => {
    const rows = brief(
      [party('P', 'S', ['x'])],
      [hero('x', { level: 70, weapon: false, score: 60 })],
    );
    expect(rows[0].gaps.map((g) => g.label)).toEqual(['Lv 70/80', 'Relics B']);
    expect(rows[0].tier).toBe('S');
  });

  it('puts tier ahead of gap kind', () => {
    const rows = brief(
      [party('Top', 'S+', ['rng']), party('Mid', 'A', ['fin'])],
      [hero('rng', { score: 60 }), hero('fin', { level: 70 })],
    );
    expect(names(rows)).toEqual(['rng', 'fin']);
  });

  it('puts finite work ahead of score-only work inside a tier, despite more gaps', () => {
    const rows = brief(
      [party('P', 'S', ['rng', 'fin'])],
      [hero('rng', { score: 60 }), hero('fin', { level: 70, skills: false })],
    );
    expect(names(rows)).toEqual(['fin', 'rng']);
  });

  it('counts only farmable gaps when ordering', () => {
    const rows = brief(
      [party('P', 'S', ['two', 'one'])],
      [
        hero('two', { level: 70, skills: false }),
        hero('one', { level: 70, weapon: false, name: 'zz' }),
      ],
    );
    expect(names(rows)).toEqual(['one', 'two']);
  });

  it('breaks a tie by favorite, then name', () => {
    const rows = brief(
      [party('P', 'S', ['zed', 'amy', 'fav'])],
      [
        hero('zed', { level: 1 }),
        hero('amy', { level: 1 }),
        hero('fav', { level: 1, isFavorited: true }),
      ],
    );
    expect(names(rows)).toEqual(['fav', 'amy', 'zed']);
  });

  it('keeps the first three by default and all of them when fewer', () => {
    const idsOf = ['a', 'b', 'c', 'd', 'e'];
    const heroes = idsOf.map((id) => hero(id, { level: 1 }));
    expect(names(brief([party('P', 'S', idsOf)], heroes))).toEqual(['a', 'b', 'c']);
    expect(names(brief([party('P', 'S', ['a', 'b'])], heroes))).toEqual(['a', 'b']);
    expect(names(brief([party('P', 'S', idsOf)], heroes, 4))).toHaveLength(4);
  });

  it('promotes the next candidate when a listed entity finishes', () => {
    const idsOf = ['a', 'b', 'c', 'd'];
    const heroes = idsOf.map((id) => hero(id, { level: 1 }));
    heroes[0] = hero('a');
    expect(names(brief([party('P', 'S', idsOf)], heroes))).toEqual(['b', 'c', 'd']);
  });

  it('is empty with no parties or nothing farmable', () => {
    expect(brief([], [hero('x', { level: 1 })])).toEqual([]);
    expect(brief([party('P', 'S', ['x'])], [hero('x', { weapon: false })])).toEqual([]);
  });
});
