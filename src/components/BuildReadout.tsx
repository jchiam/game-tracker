import { getProgressStyle } from '@/utils/progressGradient';
import { displayCompletion, type Completion } from '@/utils/completion';
import { ScoreBadge } from '@/components/ScoreBadge';
import '@/components/BuildReadout.css';

interface BuildReadoutProps {
  /** The entity's completion (`calculateCompletion`). */
  completion: Completion;
  /** Gear score, negative when it cannot be computed. Omitted for games that do not score gear. */
  score?: number;
}

/**
 * Roster-card header panel: completion as a labelled whole percentage, and
 * below it the gear score (`ScoreBadge`) where the game has one
 * (`shared-completion-percent`). While a target is unset, a marker names it, or
 * takes the badge's place when there is no target to score gear against.
 */
export function BuildReadout({ completion, score }: BuildReadoutProps) {
  const { percent, missingTargets, noTargetSet } = completion;
  const gearHasNoTarget = score !== undefined && score < 0 && noTargetSet;
  const missing = `No target set for ${missingTargets.join(', ')}`;
  return (
    <div className="build-readout">
      <div className="build-readout-row build-readout-completion">
        <span className="build-readout-label">Complete</span>
        <span
          className="build-readout-value"
          style={{ color: getProgressStyle(percent, 0, 100).color }}
        >
          {displayCompletion(percent)}%
        </span>
      </div>
      {score !== undefined && <ScoreBadge score={score} />}
      {gearHasNoTarget ? (
        <div
          className="build-readout-row"
          role="note"
          aria-label={`Gear: ${missing}`}
          title={missing}
        >
          <span className="build-readout-label">Gear</span>
          <span className="build-readout-marker">No target</span>
        </div>
      ) : (
        missingTargets.map((name) => (
          <div
            key={name}
            className="build-readout-marker build-readout-missing"
            role="note"
          >{`No ${name} target`}</div>
        ))
      )}
    </div>
  );
}
