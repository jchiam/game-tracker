/** Stage at which Mindscape Core Advancement 1 raises the level cap to 90. */
const ADVANCEMENT_1 = 2;
/** Stage at which Mindscape Core Advancement 2 raises the level cap to 100. */
const ADVANCEMENT_2 = 3;

/**
 * A P5X Thief's live level cap: 80, raised to 90 and then 100 by Mindscape Core
 * Advancement 1 and 2. A Thief the catalog does not mark `hasMindscapeCore` stays
 * at 80 whatever progress is stored. The cap is derived, never stored, and never
 * clamps the tracked level — a level above it is flagged by the card instead.
 */
export function p5xLevelCap({
  hasMindscapeCore,
  mindscapeCoreProgress,
}: {
  hasMindscapeCore: boolean;
  mindscapeCoreProgress: number;
}): number {
  if (!hasMindscapeCore) return 80;
  if (mindscapeCoreProgress >= ADVANCEMENT_2) return 100;
  if (mindscapeCoreProgress >= ADVANCEMENT_1) return 90;
  return 80;
}
