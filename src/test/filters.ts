import { fireEvent, screen, within } from '@testing-library/react';

/**
 * Roster filter-editor helpers (`roster-predicate-filter`): the page shows a
 * summary bar; chips live in the `Filters` dialog and edit a draft until
 * Apply.
 */

/** A chip by its label, or `[facet label, chip label]` for a chip in a labelled facet. */
export type ChipRef = string | readonly [facet: string, label: string];

/** The summary bar's `Filters` button (its name carries the applied count). */
export const filtersButton = () => screen.getByRole('button', { name: /^Filters/ });

/** The open filter editor dialog (its `.modal-content`). Throws when closed. */
export function filterEditor(): HTMLElement {
  const heading = screen.getByRole('heading', { name: 'Filters' });
  return heading.closest('.modal-content') as HTMLElement;
}

/** Whether the filter editor dialog is open. */
export const isFilterEditorOpen = () => screen.queryByRole('heading', { name: 'Filters' }) !== null;

/** Open the filter editor. */
export function openFilters() {
  fireEvent.click(filtersButton());
}

/** A chip button inside the open editor. */
export function editorChip(ref: ChipRef): HTMLElement {
  const editor = filterEditor();
  if (typeof ref === 'string') return within(editor).getByRole('button', { name: ref });
  const [facet, label] = ref;
  return within(within(editor).getByRole('group', { name: facet })).getByRole('button', {
    name: label,
  });
}

/** Click chips in the open editor's draft. */
export function toggleDraft(...refs: ChipRef[]) {
  for (const ref of refs) fireEvent.click(editorChip(ref));
}

/** Apply the open editor's draft. */
export function applyEditor() {
  fireEvent.click(within(filterEditor()).getByRole('button', { name: 'Apply' }));
}

/** Cancel the open editor. */
export function cancelEditor() {
  fireEvent.click(within(filterEditor()).getByRole('button', { name: 'Cancel' }));
}

/** Open the editor, toggle each chip in the draft, and Apply — one projection change. */
export function applyFilters(...refs: ChipRef[]) {
  openFilters();
  toggleDraft(...refs);
  applyEditor();
}
