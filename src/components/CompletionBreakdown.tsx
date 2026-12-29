import { useId } from 'react';
import { getProgressStyle } from '@/utils/progressGradient';
import {
  displayCompletion,
  formatPoints,
  largestGapIndex,
  type Completion,
} from '@/utils/completion';
import '@/components/CompletionBreakdown.css';

interface CompletionBreakdownProps {
  /** The entity's completion (`calculateCompletion`). */
  completion: Completion;
  isOpen: boolean;
  onToggle: () => void;
}

/**
 * Completion percentage that expands into its parts, each with the points
 * earned and possible out of 100. Controlled: `GameCardShell` owns the open
 * state, because only a render of the shell re-measures the edit body height.
 */
export function CompletionBreakdown({ completion, isOpen, onToggle }: CompletionBreakdownProps) {
  const listId = useId();
  const { percent, parts } = completion;
  const largestGap = largestGapIndex(parts);
  return (
    <div className="completion-breakdown">
      <button
        type="button"
        className="completion-breakdown-toggle"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        onClick={onToggle}
      >
        <span>Complete</span>{' '}
        <span
          className="completion-breakdown-percent"
          style={{ color: getProgressStyle(percent, 0, 100).color }}
        >
          {displayCompletion(percent)}%
        </span>
        <span className="completion-breakdown-chevron" aria-hidden="true">
          ▾
        </span>
      </button>
      {isOpen && (
        <ul className="completion-breakdown-list" id={listId}>
          {parts.map((part, i) => (
            <li key={part.id} className="completion-breakdown-row">
              <span>{part.label}</span>{' '}
              {!part.hasTarget && (
                <>
                  <span className="completion-breakdown-no-target">No target</span>{' '}
                </>
              )}
              {i === largestGap && (
                <>
                  <span className="completion-breakdown-mark">Most to gain</span>{' '}
                </>
              )}
              <span className="completion-breakdown-points">
                {formatPoints(part.earned)} / {formatPoints(part.possible)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
