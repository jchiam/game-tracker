import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

describe('imagekit', () => {
  describe('toImageKitPath', () => {
    it('strips the /assets prefix', async () => {
      const { toImageKitPath } = await import('@/lib/imagekit');
      expect(toImageKitPath('/assets/reverse-1999/file.png')).toBe('/reverse_1999/file.png');
    });

    it('replaces hyphens in directory segments with underscores', async () => {
      const { toImageKitPath } = await import('@/lib/imagekit');
      expect(toImageKitPath('/assets/honkai-star-rail/characters/file.png')).toBe(
        '/honkai_star_rail/characters/file.png',
      );
    });

    it('leaves the filename segment unchanged', async () => {
      const { toImageKitPath } = await import('@/lib/imagekit');
      expect(toImageKitPath('/assets/reverse-1999/37-mugshot.png')).toBe(
        '/reverse_1999/37-mugshot.png',
      );
    });

    it('handles paths with no directory segments', async () => {
      const { toImageKitPath } = await import('@/lib/imagekit');
      expect(toImageKitPath('/assets/file.png')).toBe('/file.png');
    });

    it('replaces all non-alphanumeric characters in directory segments', async () => {
      const { toImageKitPath } = await import('@/lib/imagekit');
      expect(toImageKitPath('/assets/my.dir/sub dir/file.png')).toBe('/my_dir/sub_dir/file.png');
    });
  });

  describe('when ImageKit is not configured', () => {
    beforeEach(() => {
      vi.resetModules();
      vi.stubEnv('VITE_IMAGEKIT_URL_ENDPOINT', '');
    });

    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it('isImageKitEnabled is false', async () => {
      const { isImageKitEnabled } = await import('@/lib/imagekit');
      expect(isImageKitEnabled).toBe(false);
    });

    it('getMugshotUrl returns the local path', async () => {
      const { getMugshotUrl } = await import('@/lib/imagekit');
      expect(getMugshotUrl('/assets/reverse-1999/mugshot.png')).toBe(
        '/assets/reverse-1999/mugshot.png',
      );
    });

    it('getAvatarUrl returns the local path', async () => {
      const { getAvatarUrl } = await import('@/lib/imagekit');
      expect(getAvatarUrl('/assets/reverse-1999/mugshot.png')).toBe(
        '/assets/reverse-1999/mugshot.png',
      );
    });

    it('getPersonaMugshotUrl returns the local path', async () => {
      const { getPersonaMugshotUrl } = await import('@/lib/imagekit');
      expect(getPersonaMugshotUrl('/assets/persona-5x/personas/arsene.webp')).toBe(
        '/assets/persona-5x/personas/arsene.webp',
      );
    });

    it('getPersonaAvatarUrl returns the local path', async () => {
      const { getPersonaAvatarUrl } = await import('@/lib/imagekit');
      expect(getPersonaAvatarUrl('/assets/persona-5x/personas/arsene.webp')).toBe(
        '/assets/persona-5x/personas/arsene.webp',
      );
    });

    it('getLightConeUrl returns the local path', async () => {
      const { getLightConeUrl } = await import('@/lib/imagekit');
      expect(getLightConeUrl('/assets/honkai-star-rail/light-cones/23024.webp')).toBe(
        '/assets/honkai-star-rail/light-cones/23024.webp',
      );
    });

    it('getZzzAgentMugshotUrl returns the local path', async () => {
      const { getZzzAgentMugshotUrl } = await import('@/lib/imagekit');
      expect(getZzzAgentMugshotUrl('/assets/zenless-zone-zero/agents/1191.png')).toBe(
        '/assets/zenless-zone-zero/agents/1191.png',
      );
    });

    it('getZzzAgentAvatarUrl returns the local path', async () => {
      const { getZzzAgentAvatarUrl } = await import('@/lib/imagekit');
      expect(getZzzAgentAvatarUrl('/assets/zenless-zone-zero/agents/1191.png')).toBe(
        '/assets/zenless-zone-zero/agents/1191.png',
      );
    });

    it('getZzzDiscSuitIconUrl returns the local path', async () => {
      const { getZzzDiscSuitIconUrl } = await import('@/lib/imagekit');
      expect(getZzzDiscSuitIconUrl('/assets/zenless-zone-zero/disc-suits/31000.png')).toBe(
        '/assets/zenless-zone-zero/disc-suits/31000.png',
      );
    });

    it('getZzzWEngineIconUrl returns the local path', async () => {
      const { getZzzWEngineIconUrl } = await import('@/lib/imagekit');
      expect(getZzzWEngineIconUrl('/assets/zenless-zone-zero/wengines/14119.png')).toBe(
        '/assets/zenless-zone-zero/wengines/14119.png',
      );
    });

    it('getCznFragmentSetIconUrl returns the local path', async () => {
      const { getCznFragmentSetIconUrl } = await import('@/lib/imagekit');
      expect(
        getCznFragmentSetIconUrl('/assets/chaos-zero-nightmare/fragment-sets/black-wing.webp'),
      ).toBe('/assets/chaos-zero-nightmare/fragment-sets/black-wing.webp');
    });

    it('getCznCombatantFaceUrl returns the local face path', async () => {
      const { getCznCombatantFaceUrl } = await import('@/lib/imagekit');
      expect(getCznCombatantFaceUrl('/assets/chaos-zero-nightmare/combatants/haru.webp')).toBe(
        '/assets/chaos-zero-nightmare/combatant-faces/haru.webp',
      );
    });

    it('getSpCharacterAvatarUrl returns the local path', async () => {
      const { getSpCharacterAvatarUrl } = await import('@/lib/imagekit');
      expect(getSpCharacterAvatarUrl('/assets/silver-palace/characters/rex.webp')).toBe(
        '/assets/silver-palace/characters/rex.webp',
      );
    });

    it('getSpImplementSetIconUrl returns the local path', async () => {
      const { getSpImplementSetIconUrl } = await import('@/lib/imagekit');
      expect(getSpImplementSetIconUrl('/assets/silver-palace/implement-sets/elitism.webp')).toBe(
        '/assets/silver-palace/implement-sets/elitism.webp',
      );
    });

    it('getZzzBangbooIconUrl returns the local path', async () => {
      const { getZzzBangbooIconUrl } = await import('@/lib/imagekit');
      expect(getZzzBangbooIconUrl('/assets/zenless-zone-zero/bangboos/912.png')).toBe(
        '/assets/zenless-zone-zero/bangboos/912.png',
      );
    });

    it('getItemIconUrl returns the local path', async () => {
      const { getItemIconUrl } = await import('@/lib/imagekit');
      expect(getItemIconUrl('/assets/persona-5-phantom-x/items/venus-gem.webp')).toBe(
        '/assets/persona-5-phantom-x/items/venus-gem.webp',
      );
    });

    it('getDeviceImageUrl returns the local path', async () => {
      const { getDeviceImageUrl } = await import('@/lib/imagekit');
      expect(getDeviceImageUrl('/assets/digimon/devices/vital-bracelet-white.webp')).toBe(
        '/assets/digimon/devices/vital-bracelet-white.webp',
      );
    });
  });

  describe('when ImageKit is configured', () => {
    beforeEach(() => {
      vi.resetModules();
      vi.stubEnv('VITE_IMAGEKIT_URL_ENDPOINT', 'https://ik.imagekit.io/test');
    });

    afterEach(() => {
      vi.unstubAllEnvs();
    });

    it('isImageKitEnabled is true', async () => {
      const { isImageKitEnabled } = await import('@/lib/imagekit');
      expect(isImageKitEnabled).toBe(true);
    });

    it('getMugshotUrl returns a top-anchored square crop capped at 480px without upscaling', async () => {
      const { getMugshotUrl } = await import('@/lib/imagekit');
      expect(getMugshotUrl('/assets/reverse-1999/mugshot.png')).toBe(
        'https://ik.imagekit.io/test/tr:fo-top,ar-1-1:w-480,c-at_max/reverse_1999/mugshot.png',
      );
    });

    it('getAvatarUrl returns a face-centered 128px crop URL', async () => {
      const { getAvatarUrl } = await import('@/lib/imagekit');
      expect(getAvatarUrl('/assets/reverse-1999/mugshot.png')).toBe(
        'https://ik.imagekit.io/test/tr:w-128,h-128,fo-face,c-at_max/reverse_1999/mugshot.png',
      );
    });

    it('getPersonaMugshotUrl applies the same capped mugshot crop as thieves', async () => {
      const { getPersonaMugshotUrl } = await import('@/lib/imagekit');
      expect(getPersonaMugshotUrl('/assets/persona-5x/personas/arsene.webp')).toBe(
        'https://ik.imagekit.io/test/tr:fo-top,ar-1-1:w-480,c-at_max/persona_5x/personas/arsene.webp',
      );
    });

    it('getPersonaAvatarUrl returns a face-centered 128px crop URL', async () => {
      const { getPersonaAvatarUrl } = await import('@/lib/imagekit');
      expect(getPersonaAvatarUrl('/assets/persona-5x/personas/arsene.webp')).toBe(
        'https://ik.imagekit.io/test/tr:w-128,h-128,fo-face,c-at_max/persona_5x/personas/arsene.webp',
      );
    });

    it('getLightConeUrl returns an untransformed URL with the converted path', async () => {
      const { getLightConeUrl } = await import('@/lib/imagekit');
      expect(getLightConeUrl('/assets/honkai-star-rail/light-cones/23024.webp')).toBe(
        'https://ik.imagekit.io/test/honkai_star_rail/light_cones/23024.webp',
      );
    });

    it('getZzzAgentMugshotUrl chains trim, height-relative extract, and 256px width', async () => {
      const { getZzzAgentMugshotUrl } = await import('@/lib/imagekit');
      expect(getZzzAgentMugshotUrl('/assets/zenless-zone-zero/agents/1191.png')).toBe(
        'https://ik.imagekit.io/test/tr:t-true:h-0.45,ar-1-1,cm-extract,fo-top:w-256/zenless_zone_zero/agents/1191.png',
      );
    });

    it('getZzzAgentAvatarUrl applies the same crop chain at 128px', async () => {
      const { getZzzAgentAvatarUrl } = await import('@/lib/imagekit');
      expect(getZzzAgentAvatarUrl('/assets/zenless-zone-zero/agents/1191.png')).toBe(
        'https://ik.imagekit.io/test/tr:t-true:h-0.45,ar-1-1,cm-extract,fo-top:w-128/zenless_zone_zero/agents/1191.png',
      );
    });

    it('getZzzDiscSuitIconUrl resizes to 128px with no crop', async () => {
      const { getZzzDiscSuitIconUrl } = await import('@/lib/imagekit');
      expect(getZzzDiscSuitIconUrl('/assets/zenless-zone-zero/disc-suits/31000.png')).toBe(
        'https://ik.imagekit.io/test/tr:w-128/zenless_zone_zero/disc_suits/31000.png',
      );
    });

    it('getZzzWEngineIconUrl resizes to 128px with no crop', async () => {
      const { getZzzWEngineIconUrl } = await import('@/lib/imagekit');
      expect(getZzzWEngineIconUrl('/assets/zenless-zone-zero/wengines/14119.png')).toBe(
        'https://ik.imagekit.io/test/tr:w-128/zenless_zone_zero/wengines/14119.png',
      );
    });

    it('getCznFragmentSetIconUrl resizes to at most 128px without upscaling', async () => {
      const { getCznFragmentSetIconUrl } = await import('@/lib/imagekit');
      expect(
        getCznFragmentSetIconUrl('/assets/chaos-zero-nightmare/fragment-sets/black-wing.webp'),
      ).toBe(
        'https://ik.imagekit.io/test/tr:w-128,c-at_max/chaos_zero_nightmare/fragment_sets/black-wing.webp',
      );
    });

    it('getCznCombatantFaceUrl resizes the face crop to at most 256px without upscaling', async () => {
      const { getCznCombatantFaceUrl } = await import('@/lib/imagekit');
      expect(getCznCombatantFaceUrl('/assets/chaos-zero-nightmare/combatants/haru.webp')).toBe(
        'https://ik.imagekit.io/test/tr:w-256,c-at_max/chaos_zero_nightmare/combatant_faces/haru.webp',
      );
    });

    it('getSpCharacterAvatarUrl takes the top square at 256px, never by face detection', async () => {
      const { getSpCharacterAvatarUrl } = await import('@/lib/imagekit');
      expect(getSpCharacterAvatarUrl('/assets/silver-palace/characters/detective--male.webp')).toBe(
        'https://ik.imagekit.io/test/tr:fo-top,ar-1-1:w-256,c-at_max/silver_palace/characters/detective--male.webp',
      );
    });

    it('getSpImplementSetIconUrl resizes to at most 128px without upscaling', async () => {
      const { getSpImplementSetIconUrl } = await import('@/lib/imagekit');
      expect(
        getSpImplementSetIconUrl('/assets/silver-palace/implement-sets/embers-and-flame.webp'),
      ).toBe(
        'https://ik.imagekit.io/test/tr:w-128,c-at_max/silver_palace/implement_sets/embers-and-flame.webp',
      );
    });

    it('getZzzBangbooIconUrl resizes to 128px with no crop', async () => {
      const { getZzzBangbooIconUrl } = await import('@/lib/imagekit');
      expect(getZzzBangbooIconUrl('/assets/zenless-zone-zero/bangboos/912.png')).toBe(
        'https://ik.imagekit.io/test/tr:w-128/zenless_zone_zero/bangboos/912.png',
      );
    });

    it('getDeviceImageUrl contain-fits inside a 480px box without cropping or upscaling', async () => {
      const { getDeviceImageUrl } = await import('@/lib/imagekit');
      expect(getDeviceImageUrl('/assets/digimon/devices/vital-bracelet-white.webp')).toBe(
        'https://ik.imagekit.io/test/tr:w-480,h-480,c-at_max/digimon/devices/vital-bracelet-white.webp',
      );
    });

    it('getItemIconUrl resizes to 64px without upscaling', async () => {
      const { getItemIconUrl } = await import('@/lib/imagekit');
      expect(getItemIconUrl('/assets/persona-5-phantom-x/items/venus-gem.webp')).toBe(
        'https://ik.imagekit.io/test/tr:w-64,c-at_max/persona_5_phantom_x/items/venus-gem.webp',
      );
    });

    it('trims whitespace from the URL endpoint env var', async () => {
      vi.resetModules();
      vi.stubEnv('VITE_IMAGEKIT_URL_ENDPOINT', '  https://ik.imagekit.io/test  ');
      const { getMugshotUrl } = await import('@/lib/imagekit');
      expect(getMugshotUrl('/assets/reverse-1999/mugshot.png')).toBe(
        'https://ik.imagekit.io/test/tr:fo-top,ar-1-1:w-480,c-at_max/reverse_1999/mugshot.png',
      );
    });
  });
});
