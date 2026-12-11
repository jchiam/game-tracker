import type { CSSProperties } from 'react';
import type { InlineIcon } from '@/types';

interface StatChipProps {
  label: string;
  style?: CSSProperties;
  className?: string;
  /** Image led before the label, sized to the chip text. */
  icon?: InlineIcon;
}

export function StatChip({ label, style, className, icon }: StatChipProps) {
  return (
    <span className={className ? `stat-chip ${className}` : 'stat-chip'} style={style}>
      {icon && <img className="stat-chip-icon" src={icon.src} alt={icon.alt} />}
      {label}
    </span>
  );
}
