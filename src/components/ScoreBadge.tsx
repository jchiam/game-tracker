import { getScoreGrade } from '@/utils/scoring';
import './ScoreBadge.css';

interface ScoreBadgeProps {
  /** Equipment match score in 0–100, or a negative sentinel for insufficient data. */
  score: number;
}

/**
 * The shared gear score row for every game: the label "Gear", the grade letter,
 * and the rounded score, or nothing when the score is negative (insufficient
 * data). It has no percent sign, because a percentage in the card header always
 * means completion. `BuildReadout` places it under completion.
 */
export function ScoreBadge({ score }: ScoreBadgeProps) {
  if (score < 0) return null;
  const grade = getScoreGrade(score);
  return (
    <div className={`score-badge grade-${grade.toLowerCase()}`}>
      <span className="score-badge-label">Gear</span>
      <span className="score-badge-readout">
        <span className="score-badge-grade">{grade}</span>
        <span className="score-badge-value">{score.toFixed(0)}</span>
      </span>
    </div>
  );
}
