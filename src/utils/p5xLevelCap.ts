/** Stage at which Mindscape Core Increase Level Cap 1 raises the level cap to 90. */
const LEVEL_CAP_1_STAGE = 2;
/** Stage at which Mindscape Core Increase Level Cap 2 raises the level cap to 100. */
const LEVEL_CAP_2_STAGE = 3;

/**
 * A P5X Thief's live level cap: 80, raised to 90 and then 100 by the two Mindscape Core
 * Increase Level Cap stages. A Thief the catalog does not mark `hasMindscapeCore` stays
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
  if (mindscapeCoreProgress >= LEVEL_CAP_2_STAGE) return 100;
  if (mindscapeCoreProgress >= LEVEL_CAP_1_STAGE) return 90;
  return 80;
}
