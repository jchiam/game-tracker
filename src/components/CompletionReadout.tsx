import { getProgressStyle } from '@/utils/progressGradient';
import { displayCompletion, type Completion } from '@/utils/completion';
import '@/components/CompletionReadout.css';

interface CompletionReadoutProps {
  /** The entity's completion (`calculateCompletion`). */
  completion: Completion;
}

/**
 * Roster-card completion readout (`shared-completion-percent`): a labelled
 * whole percentage on the investment gradient, shown beside the `ScoreBadge`
 * where a game has one. It never carries a letter grade. A "No target" marker
 * appears while a match or gear score part has no Target Build, and names the
 * missing targets in its tooltip and accessible text.
 */
export function CompletionReadout({ completion }: CompletionReadoutProps) {
  const { percent, missingTargets } = completion;
  const missing = `No target: ${missingTargets.join(', ')}`;
  return (
    <div className="completion-readout">
      <span className="completion-readout-main">
        <span className="completion-readout-label">Complete</span>
        <span
          className="completion-readout-value"
          style={{ color: getProgressStyle(percent, 0, 100).color }}
        >
          {displayCompletion(percent)}%
        </span>
      </span>
      {missingTargets.length > 0 && (
        <span
          className="completion-readout-no-target"
          role="note"
          aria-label={missing}
          title={missing}
        >
          No target
        </span>
      )}
    </div>
  );
}
