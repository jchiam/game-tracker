import type { ScoreGrade } from '@/utils/scoring';

/**
 * Equipment pass grade — the one place to change the pass line for
 * equipment-match scores, in every game. A score graded at this grade or
 * better is good enough: its Gap Rule closes (`scoreGap` in
 * `src/utils/buildPriority.ts`), so the entity is no longer called out for
 * relics / discs / fragments / cartridges / revelations in the Priority view
 * or the Grind Brief.
 *
 * It names a grade, not a percentage, so it follows the shared grade scale
 * (`getScoreGrade`: S≥90, A≥70, B≥50, C≥30, D). The scale itself and the
 * roster cards' score badge do not read this value.
 */
export const EQUIPMENT_SCORE_PASS_GRADE: ScoreGrade = 'A';
