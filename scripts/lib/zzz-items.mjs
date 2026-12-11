// ZZZ gate items — Hamster Cage Pass, the item that lifts Agent combat skills
// from the Lv. 11 cap to Lv. 12. The icon is HoYoWiki ZZZ entry 33's icon_url
// (a 256² transparent PNG on act-webstatic.hoyoverse.com, the same CDN the
// Bangboo icons come from). Fandom's copy sits behind a Cloudflare challenge.
// Rendering and upload are the shared step in scripts/lib/item-icons.mjs; the
// app's table is src/pages/zenless-zone-zero/gateItems.ts.

export const GAME = 'zenless-zone-zero';

export const GATE_ITEMS = [
  {
    id: 'hamster-cage-pass',
    name: 'Hamster Cage Pass',
    source:
      'https://act-webstatic.hoyoverse.com/event-static-hoyowiki-admin/2024/09/02/605040b0959e22d31a72e6ef74f064d6_1535631515243165006.png',
  },
];
