import { describe, it, expect } from 'vitest';
import { describeSelect } from '@/lib/queryDescription';

describe('describeSelect', () => {
  it('describes a select with no embeds as the table alone', () => {
    expect(describeSelect('ae_tracked_operators', 'id, operator_id, level, deleted_at')).toEqual({
      table: 'ae_tracked_operators',
    });
  });

  it('lists each embedded table, dropping the columns', () => {
    expect(
      describeSelect(
        'p5x_tracked_thieves',
        'id, thief_id, p5x_revelation_cards ( slot, set_id ), p5x_revelation_preferences ( stat )',
      ),
    ).toEqual({
      table: 'p5x_tracked_thieves',
      children: [{ table: 'p5x_revelation_cards' }, { table: 'p5x_revelation_preferences' }],
    });
  });

  it('nests an embed inside an embed, across line breaks', () => {
    const select = `id, character_id, deleted_at, hsr_equipped_relics ( id, slot, hsr_relic_substats ( stat_type ) ),
      hsr_build_preference_main_stats ( id, slot ),
      hsr_build_preference_sub_stats ( id, stat )`;
    expect(describeSelect('hsr_tracked_characters', select)).toEqual({
      table: 'hsr_tracked_characters',
      children: [
        { table: 'hsr_equipped_relics', children: [{ table: 'hsr_relic_substats' }] },
        { table: 'hsr_build_preference_main_stats' },
        { table: 'hsr_build_preference_sub_stats' },
      ],
    });
  });

  it('reads a star embed', () => {
    expect(describeSelect('hsr_parties', 'id, name, hsr_party_members ( * )')).toEqual({
      table: 'hsr_parties',
      children: [{ table: 'hsr_party_members' }],
    });
  });

  it.each([
    ['an alias', 'id, members:hsr_party_members ( * )'],
    ['a join hint', 'id, hsr_party_members!inner ( * )'],
    ['an unclosed embed', 'id, hsr_party_members ( slot'],
    ['a stray closing parenthesis', 'id, name )'],
  ])('throws on %s', (_what, select) => {
    expect(() => describeSelect('hsr_parties', select)).toThrow();
  });
});
