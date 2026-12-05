// Unit tests for the Lufelnet Mindscape Core scan and guards. Fixtures are
// small strings shaped like lufel.net/data/character_info_glb.js; the live
// file is exercised by the weekly update workflow, not here.
import { describe, it, expect } from 'vitest';
import {
  parseLufelCharacterData,
  validateLufelPins,
  resolveMindscapeCore,
  reportKrAhead,
  formatCoreAddedLine,
} from './p5x-lufel.mjs';

const GLB = `window.characterList = window.characterList || {
    mainParty: ["유스케", "J&C"],
};

// Character data (basic info only - detailed info will be merged from KR data)
window.characterData = window.characterData || {};
Object.assign(window.characterData, {
    "원더": { "role": "", "release_order": 1 },
    "유스케": {
        "role": "Sweeper",
        "has_innate": true,
        "release_order": 20
    },
    "J&C": { "limit": true, "has_innate": true },
    "렌": { "has_innate": false },
});
`;

const flagged = (map) =>
  [...map]
    .filter(([, e]) => e.hasInnate)
    .map(([k]) => k)
    .sort();

describe('parseLufelCharacterData', () => {
  it('reads every entry of an Object.assign(window.characterData, {...}) block', () => {
    const data = parseLufelCharacterData(GLB);
    expect([...data.keys()]).toEqual(['원더', '유스케', 'J&C', '렌']);
    expect(flagged(data)).toEqual(['J&C', '유스케']);
  });

  it('reads the window.characterData = {...} form', () => {
    const data = parseLufelCharacterData(
      `window.characterData = { "a": { "has_innate": true }, "b": {} };`,
    );
    expect(flagged(data)).toEqual(['a']);
    expect(data.has('b')).toBe(true);
  });

  it('merges several assignment blocks', () => {
    const data = parseLufelCharacterData(
      `Object.assign(window.characterData, { "a": { "has_innate": true } });
       Object.assign(window.characterData, { "b": { "has_innate": true } });`,
    );
    expect(flagged(data)).toEqual(['a', 'b']);
  });

  it('never credits a has_innate inside a nested object', () => {
    const data = parseLufelCharacterData(
      `window.characterData = {
        "a": { "minimum_stats_glb": { "has_innate": true } },
        "b": { "nested": { "deeper": { "has_innate": true } }, "has_innate": false }
      };`,
    );
    expect(flagged(data)).toEqual([]);
  });

  it('ignores braces, quotes, and the flag name inside string values and comments', () => {
    const data = parseLufelCharacterData(
      `window.characterData = {
        "a": { "tag": "}{ \\"has_innate\\": true", "note": 'it\\'s }' },
        /* "c": { "has_innate": true }, */
        // "d": { "has_innate": true },
        "b": { "url": "https://lufel.net/{x}", "has_innate": true }
      };`,
    );
    expect([...data.keys()]).toEqual(['a', 'b']);
    expect(flagged(data)).toEqual(['b']);
  });

  it('decodes escaped keys', () => {
    const data = parseLufelCharacterData(
      `window.characterData = { "\\uC720\\uC2A4\\uCF00": { "has_innate": true } };`,
    );
    expect(flagged(data)).toEqual(['유스케']);
  });

  it('ignores scalar top-level values', () => {
    const data = parseLufelCharacterData(
      `window.characterData = { "version": "4.14", "a": { "has_innate": true } };`,
    );
    expect([...data.keys()]).toEqual(['a']);
  });

  it('throws a shape error when no characterData assignment exists', () => {
    expect(() => parseLufelCharacterData('window.somethingElse = {};')).toThrow(
      /shape changed: no window\.characterData assignment/,
    );
  });

  it('ignores "has_innate" used as a value, not a key', () => {
    const data = parseLufelCharacterData(
      `window.characterData = { "a": { "tags": ["has_innate", true] } };`,
    );
    expect(flagged(data)).toEqual([]);
  });

  it('keeps one entry per key across blocks, flagged if any block flags it', () => {
    const data = parseLufelCharacterData(
      `Object.assign(window.characterData, { "a": { "has_innate": true } });
       Object.assign(window.characterData, { "a": { "role": "x" } });`,
    );
    expect([...data.keys()]).toEqual(['a']);
    expect(flagged(data)).toEqual(['a']);
  });

  it('treats a lone slash outside strings as plain text, not a comment', () => {
    const data = parseLufelCharacterData(
      `window.characterData = { "a": { "ratio": 1/2, "has_innate": true } };`,
    );
    expect(flagged(data)).toEqual(['a']);
  });

  it("captures an entry's own name_en as nameEn", () => {
    const data = parseLufelCharacterData(
      'window.characterData = { "유스케": { "name_en": "Yusuke \u0026 Co", "has_innate": true } };',
    );
    expect(data.get('유스케')).toEqual({ hasInnate: true, nameEn: 'Yusuke & Co' });
  });

  it('leaves nameEn null when absent or not a string', () => {
    const data = parseLufelCharacterData(
      'window.characterData = { "a": { "role": "x" }, "b": { "name_en": null } };',
    );
    expect(data.get('a').nameEn).toBeNull();
    expect(data.get('b').nameEn).toBeNull();
  });

  it('ignores a name_en nested inside an entry', () => {
    const data = parseLufelCharacterData(
      'window.characterData = { "a": { "skin": { "name_en": "Summer" } } };',
    );
    expect(data.get('a').nameEn).toBeNull();
  });

  it('throws a shape error on an unterminated string literal', () => {
    expect(() => parseLufelCharacterData('window.characterData = { "a": { "tag": "open')).toThrow(
      /shape changed: unterminated string literal/,
    );
  });

  it('throws a shape error on an unterminated block comment', () => {
    expect(() => parseLufelCharacterData('window.characterData = { /* "a": {} ')).toThrow(
      /shape changed: unterminated block comment/,
    );
  });

  it('throws a shape error when a trailing line comment hides the closing brace', () => {
    expect(() => parseLufelCharacterData('window.characterData = { "a": {} // }')).toThrow(
      /shape changed: characterData object never closes/,
    );
  });

  it('throws a shape error when the object never closes', () => {
    expect(() =>
      parseLufelCharacterData('window.characterData = { "a": { "has_innate": true }'),
    ).toThrow(/shape changed: characterData object never closes/);
  });
});

describe('validateLufelPins', () => {
  it('accepts a valid seed', () => {
    const pins = [
      { lufelKey: '유스케', id: 'yusuke-kitagawa', note: 'x' },
      { lufelKey: 'J&C', id: 'justine-and-caroline' },
    ];
    expect(validateLufelPins(pins)).toBe(pins);
  });

  it('rejects a non-array', () => {
    expect(() => validateLufelPins({})).toThrow(/must be a JSON array/);
  });

  it('rejects a missing lufelKey or id', () => {
    expect(() => validateLufelPins([{ id: 'a' }])).toThrow(/lufelKey must be a non-empty string/);
    expect(() => validateLufelPins([{ lufelKey: 'k' }])).toThrow(/id must be a non-empty string/);
  });

  it('rejects a duplicate lufelKey or id', () => {
    expect(() =>
      validateLufelPins([
        { lufelKey: 'k', id: 'a' },
        { lufelKey: 'k', id: 'b' },
      ]),
    ).toThrow(/duplicate lufelKey k/);
    expect(() =>
      validateLufelPins([
        { lufelKey: 'k', id: 'a' },
        { lufelKey: 'l', id: 'a' },
      ]),
    ).toThrow(/duplicate id a/);
  });
});

describe('resolveMindscapeCore', () => {
  const pins = [
    { lufelKey: '유스케', id: 'yusuke-kitagawa' },
    { lufelKey: 'J&C', id: 'justine-and-caroline' },
    { lufelKey: '렌', id: 'ren-amamiya' },
  ];
  const catalogIds = new Set(['yusuke-kitagawa', 'justine-and-caroline', 'ren-amamiya', 'ann']);
  const globalData = parseLufelCharacterData(GLB);
  const base = { globalData, pins, catalogIds, committedTrue: [] };

  it('maps flagged keys to ids; unused pins are allowed', () => {
    const { flaggedIds, added, removed } = resolveMindscapeCore(base);
    expect([...flaggedIds].sort()).toEqual(['justine-and-caroline', 'yusuke-kitagawa']);
    expect(added).toEqual(['justine-and-caroline', 'yusuke-kitagawa']);
    expect(removed).toEqual([]);
  });

  it('reports only newly flagged ids as added', () => {
    const { added } = resolveMindscapeCore({ ...base, committedTrue: ['yusuke-kitagawa'] });
    expect(added).toEqual(['justine-and-caroline']);
  });

  it('fails naming a flagged key with no pin', () => {
    expect(() => resolveMindscapeCore({ ...base, pins: pins.slice(1) })).toThrow(
      /unpinned key\(s\): 유스케/,
    );
  });

  it('fails naming a pinned id missing from the catalog', () => {
    expect(() =>
      resolveMindscapeCore({ ...base, catalogIds: new Set(['yusuke-kitagawa']) }),
    ).toThrow(/not in the catalog: justine-and-caroline — add the thief to the overlay seed/);
  });

  it('fails on an invalid pins seed', () => {
    expect(() => resolveMindscapeCore({ ...base, pins: [{ id: 'x' }] })).toThrow(/lufelKey/);
  });

  it('fails when a committed flag would be dropped', () => {
    expect(() =>
      resolveMindscapeCore({ ...base, committedTrue: ['ren-amamiya', 'yusuke-kitagawa'] }),
    ).toThrow(/would clear Mindscape Core on: ren-amamiya — pass --allow-removals/);
  });

  it('clears a committed flag with allowRemovals', () => {
    const { removed } = resolveMindscapeCore({
      ...base,
      committedTrue: ['ren-amamiya'],
      allowRemovals: true,
    });
    expect(removed).toEqual(['ren-amamiya']);
  });

  it('fails when every flag vanished, even with allowRemovals', () => {
    const empty = parseLufelCharacterData('window.characterData = { "a": {} };');
    expect(() =>
      resolveMindscapeCore({
        ...base,
        globalData: empty,
        committedTrue: ['yusuke-kitagawa'],
        allowRemovals: true,
      }),
    ).toThrow(/shape changed: no entry carries has_innate: true/);
  });

  it('accepts zero flags when nothing is committed (bootstrap)', () => {
    const empty = parseLufelCharacterData('window.characterData = { "a": {} };');
    const { flaggedIds } = resolveMindscapeCore({ ...base, globalData: empty });
    expect(flaggedIds.size).toBe(0);
  });
});

describe('reportKrAhead', () => {
  const pins = [
    { lufelKey: '유스케', id: 'yusuke-kitagawa' },
    { lufelKey: '마코토', id: 'makoto-niijima' },
  ];
  const globalData = parseLufelCharacterData(GLB);

  it('splits KR-only flags into pinned and unpinned; omits flags global already has', () => {
    const krData = parseLufelCharacterData(`window.characterData = {
      "유스케": { "name_en": "Yusuke", "has_innate": true },
      "마코토": { "name_en": "Makoto", "has_innate": true },
      "하루": { "name_en": "Haru", "has_innate": true },
      "렌": { "name_en": "Ren", "has_innate": false },
    };`);
    expect(reportKrAhead({ krData, globalData, pins })).toEqual({
      pinned: [{ key: '마코토', id: 'makoto-niijima' }],
      unpinned: [{ key: '하루', nameEn: 'Haru' }],
    });
  });

  it('returns empty lists when KR is not ahead', () => {
    expect(reportKrAhead({ krData: globalData, globalData, pins })).toEqual({
      pinned: [],
      unpinned: [],
    });
  });
});

describe('formatCoreAddedLine', () => {
  it('prints the fixed prefix the weekly workflow greps for', () => {
    const line = formatCoreAddedLine('Yusuke Kitagawa', 'yusuke-kitagawa');
    expect(line).toBe('    ◆ core+ Yusuke Kitagawa (yusuke-kitagawa)');
    expect(line).toMatch(/^    ◆ core\+ /);
  });
});
