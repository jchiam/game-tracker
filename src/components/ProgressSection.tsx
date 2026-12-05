import type { ReactNode } from 'react';

interface ProgressSectionProps {
  label: string;
  /** Header readout; a node allows inline markup such as a warning glyph. */
  value?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function ProgressSection({ label, value, className, children }: ProgressSectionProps) {
  return (
    <div className={`progress-section${className ? ` ${className}` : ''}`}>
      <div className="section-header">
        <span>{label}</span>
        {value !== undefined && <span className="section-value">{value}</span>}
      </div>
      {children}
    </div>
  );
}
