// Unit tests for the CZN art rules, with every fetcher stubbed.
import { describe, it, expect, vi } from 'vitest';
import { combatantReuploadModes, seedFaces } from './czn-art.mjs';

describe('combatantReuploadModes', () => {
  it('reuploads nothing by default', () => {
    expect(combatantReuploadModes({ all: false, flags: {} })).toEqual({
      portraits: false,
      faces: false,
    });
  });

  it('redoes faces along with portraits', () => {
    expect(combatantReuploadModes({ all: false, flags: { combatants: true } })).toEqual({
      portraits: true,
      faces: true,
    });
  });

  it('redoes faces alone under the faces flag', () => {
    expect(combatantReuploadModes({ all: false, flags: { 'combatant-faces': true } })).toEqual({
      portraits: false,
      faces: true,
    });
  });

  it('redoes both under --reupload-all', () => {
    expect(combatantReuploadModes({ all: true, flags: {} })).toEqual({
      portraits: true,
      faces: true,
    });
  });
});

describe('seedFaces', () => {
  const facePath = (id) => `/assets/chaos-zero-nightmare/combatant-faces/${id}.webp`;
  const MD = {
    id: 'haru',
    name: 'Haru',
    sourceUrl: 'https://cdn.test/portrait_1062.webp',
    art: { charId: '1062' },
  };
  const OVERLAY = { id: 'new-unit', name: 'New Unit', sourceUrl: 'https://seed.test/new.png' };

  // ensureAsset stand-ins: one that always skips, one that always fetches.
  const skipping = () => vi.fn(async () => 'skipped');
  const uploading = () =>
    vi.fn(async ({ fetchBuffer }) => {
      try {
        await fetchBuffer();
        return 'uploaded';
      } catch {
        return 'failed';
      }
    });

  function faceDeps(overrides = {}) {
    return {
      facePath,
      download: vi.fn(async (url) => `bytes:${url}`),
      build: vi.fn(async () => ({ buffer: 'face', source: 'match' })),
      topSquare: vi.fn(async () => 'square'),
      ...overrides,
    };
  }

  it('downloads nothing for a face that is already uploaded', async () => {
    const d = faceDeps({ ensureAsset: skipping() });
    const result = await seedFaces([MD, OVERLAY], d);
    expect(result.counts).toEqual({ skipped: 2, uploaded: 0, failed: 0 });
    expect(d.download).not.toHaveBeenCalled();
    expect(d.build).not.toHaveBeenCalled();
  });

  it('passes the reupload mode and the derived face path to ensureAsset', async () => {
    const d = faceDeps({ ensureAsset: skipping(), reupload: true });
    await seedFaces([MD], d);
    expect(d.ensureAsset).toHaveBeenCalledWith(
      expect.objectContaining({
        localPath: '/assets/chaos-zero-nightmare/combatant-faces/haru.webp',
        label: 'Face for Haru',
        reupload: true,
        mimeType: 'image/webp',
      }),
    );
  });

  it('labels each upload through labelFor', async () => {
    const d = faceDeps({ ensureAsset: skipping(), labelFor: (u) => `Icon for partner ${u.name}` });
    await seedFaces([MD], d);
    expect(d.ensureAsset).toHaveBeenCalledWith(
      expect.objectContaining({ label: 'Icon for partner Haru' }),
    );
  });

  it('builds a Meta Decks face from the portrait and the face icon', async () => {
    const d = faceDeps({ ensureAsset: uploading() });
    const result = await seedFaces([MD], d);
    expect(d.download).toHaveBeenCalledWith('https://cdn.test/portrait_1062.webp');
    expect(d.download).toHaveBeenCalledWith(
      'https://cdn.czndecksmeta.com/face/character/face_character_1062.webp',
    );
    expect(d.build).toHaveBeenCalledWith({
      portrait: 'bytes:https://cdn.test/portrait_1062.webp',
      icon: 'bytes:https://cdn.czndecksmeta.com/face/character/face_character_1062.webp',
      box: undefined,
    });
    expect(result.counts.uploaded).toBe(1);
    expect(result.iconFallbacks).toEqual([]);
  });

  it('skips the icon download when a manual face box is given', async () => {
    const box = { left: 1, top: 2, side: 3 };
    const d = faceDeps({ ensureAsset: uploading() });
    await seedFaces([{ ...MD, art: { charId: '1062', faceBox: box } }], d);
    expect(d.download).toHaveBeenCalledTimes(1);
    expect(d.build).toHaveBeenCalledWith(expect.objectContaining({ icon: null, box }));
  });

  it('names combatants whose face fell back to the game icon', async () => {
    const d = faceDeps({
      ensureAsset: uploading(),
      build: vi.fn(async () => ({ buffer: 'icon', source: 'icon' })),
    });
    const result = await seedFaces([MD], d);
    expect(result.iconFallbacks).toEqual(['haru']);
  });

  it('uses the top square of overlay art and never matches', async () => {
    const d = faceDeps({ ensureAsset: uploading() });
    const result = await seedFaces([OVERLAY], d);
    expect(d.topSquare).toHaveBeenCalledWith('bytes:https://seed.test/new.png');
    expect(d.build).not.toHaveBeenCalled();
    expect(result.counts.uploaded).toBe(1);
  });

  it('counts a combatant without any portrait source as missing', async () => {
    const d = faceDeps({ ensureAsset: uploading() });
    const result = await seedFaces([{ id: 'bare', name: 'Bare', sourceUrl: null }], d);
    expect(result.missing).toEqual(['bare']);
    expect(d.ensureAsset).not.toHaveBeenCalled();
  });

  it('counts a failed face as failed and missing', async () => {
    const d = faceDeps({
      ensureAsset: uploading(),
      download: vi.fn(async () => Promise.reject(new Error('404'))),
    });
    const result = await seedFaces([MD], d);
    expect(result.counts.failed).toBe(1);
    expect(result.missing).toEqual(['haru']);
  });
});
