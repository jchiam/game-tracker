import { lazy } from 'react';
import type { ComponentType, LazyExoticComponent } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { TrackerModality } from '@/lib/modalities';
import type { BriefSource } from '@/lib/briefSource';

/** Props every game page accepts; App passes the same trio to each route. */
export interface GamePageProps {
  session: Session | null;
  isAuthLoading: boolean;
  onSignIn: () => void;
}

export interface Game {
  /** Short game id used in commits, tokens, and table prefixes: 'hsr', 'r1999', 'n2e', 'ae'. */
  id: string;
  name: string;
  /** Route path; also the prefix GameSwitcher matches to highlight the active game. */
  path: string;
  developer: string;
  description: string;
  /** GameSwitcher dropdown icon. */
  icon: string;
  /** Game accent colour (switcher metadata). */
  color: string;
  /** SelectionPage card cover image. */
  coverImage: string;
  /** SelectionPage card header background class from index.css. */
  bgClass: string;
  /** Tracker Modality — picks the home-page section and switcher group (see src/lib/modalities.ts). */
  modality: TrackerModality;
  Page: LazyExoticComponent<ComponentType<GamePageProps>>;
  /**
   * Grind Dashboard source, roster-modality games only. A thunk so the
   * registry imports no game's services or Priority config until asked.
   */
  brief?: () => Promise<BriefSource>;
}

/**
 * Single source of truth for the game roster. Adding a game here wires it into
 * the router, the GameSwitcher dropdown, and the SelectionPage grid at once —
 * see the CLAUDE.md "Wiring a New Game Into the App" checklist for the rest.
 *
 * Array order is display order (SelectionPage sections, GameSwitcher groups):
 * games played or cared about most first, then publisher clusters kept
 * adjacent (the HoYoverse pair). Deliberate — do not sort alphabetically.
 */
export const GAMES: Game[] = [
  {
    id: 'hsr',
    name: 'Honkai Star Rail',
    path: '/honkai-star-rail',
    developer: 'HoYoverse',
    description: 'Track trailblazers, relics, and warp progress.',
    icon: '/assets/icons/hsr-icon.webp',
    color: '#00ccff',
    coverImage: '/assets/honkai-star-rail/selection-cover.webp',
    bgClass: 'bg-honkai-star-rail-sel',
    modality: 'roster',
    brief: () => import('@/pages/honkai-star-rail/briefSource').then((m) => m.briefSource),
    Page: lazy(() =>
      import('@/pages/honkai-star-rail/HsrPage').then((m) => ({ default: m.HsrPage })),
    ),
  },
  {
    id: 'zzz',
    name: 'Zenless Zone Zero',
    path: '/zenless-zone-zero',
    developer: 'HoYoverse',
    description: 'Track agents, mindscapes, and party compositions.',
    icon: '/assets/icons/zzz-icon.webp',
    color: '#f5c04a',
    coverImage: '/assets/zenless-zone-zero/selection-cover.webp',
    bgClass: 'bg-zzz-sel',
    modality: 'roster',
    brief: () => import('@/pages/zenless-zone-zero/briefSource').then((m) => m.briefSource),
    Page: lazy(() =>
      import('@/pages/zenless-zone-zero/ZzzPage').then((m) => ({ default: m.ZzzPage })),
    ),
  },
  {
    id: 'r1999',
    name: 'Reverse: 1999',
    path: '/reverse-1999',
    developer: 'Bluepoch',
    description: 'Track arcanists, psychubes, and wilderness materials.',
    icon: '/assets/icons/r1999-icon.png',
    color: '#deb887',
    coverImage: '/assets/reverse-1999/selection-cover.webp',
    bgClass: 'bg-r1999-sel',
    modality: 'roster',
    brief: () => import('@/pages/reverse1999/briefSource').then((m) => m.briefSource),
    Page: lazy(() =>
      import('@/pages/reverse1999/Reverse1999Page').then((m) => ({ default: m.Reverse1999Page })),
    ),
  },
  {
    id: 'p5x',
    name: 'Persona 5: The Phantom X',
    path: '/persona-5-phantom-x',
    developer: 'Black Wing Game Studio',
    description: 'Track phantom thieves, awareness, and party compositions.',
    icon: '/assets/icons/p5x-icon.webp',
    color: '#f84f36',
    coverImage: '/assets/persona-5-phantom-x/selection-cover.webp',
    bgClass: 'bg-p5x-sel',
    modality: 'roster',
    brief: () => import('@/pages/persona-5-phantom-x/briefSource').then((m) => m.briefSource),
    Page: lazy(() =>
      import('@/pages/persona-5-phantom-x/P5xPage').then((m) => ({ default: m.P5xPage })),
    ),
  },
  {
    id: 'ae',
    name: 'Arknights: Endfield',
    path: '/arknights-endfield',
    developer: 'Hypergryph',
    description: 'Track operators, levels, and squad compositions.',
    icon: '/assets/icons/endfield-icon.png',
    color: '#47c7fd',
    coverImage: '/assets/arknights-endfield/selection-cover.webp',
    bgClass: 'bg-ae-sel',
    modality: 'roster',
    brief: () => import('@/pages/arknights-endfield/briefSource').then((m) => m.briefSource),
    Page: lazy(() =>
      import('@/pages/arknights-endfield/ArknightsEndfieldPage').then((m) => ({
        default: m.ArknightsEndfieldPage,
      })),
    ),
  },
  {
    id: 'n2e',
    name: 'Neverness to Everness',
    path: '/neverness-to-everness',
    developer: 'Hotta Studio',
    description: 'Track espers, awakenings, and team compositions.',
    icon: '/assets/icons/n2e-icon.png',
    color: '#7b2dff',
    coverImage: '/assets/neverness-to-everness/selection-cover.webp',
    bgClass: 'bg-n2e-sel',
    modality: 'roster',
    brief: () => import('@/pages/neverness-to-everness/briefSource').then((m) => m.briefSource),
    Page: lazy(() =>
      import('@/pages/neverness-to-everness/N2ePage').then((m) => ({ default: m.N2ePage })),
    ),
  },
  {
    id: 'czn',
    name: 'Chaos Zero Nightmare',
    path: '/chaos-zero-nightmare',
    developer: 'Super Creative',
    description: 'Track combatants, Manifest Ego, and team compositions.',
    icon: '/assets/icons/czn-icon.webp',
    color: '#e0325a',
    coverImage: '/assets/chaos-zero-nightmare/selection-cover.webp',
    bgClass: 'bg-czn-sel',
    modality: 'roster',
    brief: () => import('@/pages/chaos-zero-nightmare/briefSource').then((m) => m.briefSource),
    Page: lazy(() =>
      import('@/pages/chaos-zero-nightmare/CznPage').then((m) => ({ default: m.CznPage })),
    ),
  },
  {
    id: 'sp',
    name: 'Silver Palace',
    path: '/silver-palace',
    developer: 'Elementa',
    description: 'Track characters, Psyche, Motives, and team compositions.',
    icon: '/assets/icons/sp-icon.webp',
    color: '#474e8e',
    coverImage: '/assets/silver-palace/selection-cover.webp',
    bgClass: 'bg-sp-sel',
    modality: 'roster',
    brief: () => import('@/pages/silver-palace/briefSource').then((m) => m.briefSource),
    Page: lazy(() => import('@/pages/silver-palace/SpPage').then((m) => ({ default: m.SpPage }))),
  },
  {
    id: 'dgm',
    name: 'Digimon Virtual Pets',
    path: '/digimon',
    developer: 'Bandai',
    description: 'Track your digivice and virtual-pet collection.',
    icon: '/assets/icons/dgm-icon.webp',
    color: '#f0a860',
    coverImage: '/assets/digimon/selection-cover.webp',
    bgClass: 'bg-dgm-sel',
    modality: 'collection',
    Page: lazy(() =>
      import('@/pages/digimon/DigimonPage').then((m) => ({ default: m.DigimonPage })),
    ),
  },
];
