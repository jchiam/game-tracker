import type { SpTrackedCharacter } from '@/types';
import { ALL_SP_IMPLEMENT_SETS } from '@/data/silver-palace/implementSets';
import { SP_IMPLEMENT_SLOT_LABELS, type SpImplementSlot } from '@/data/silver-palace/implements';
import { EquipmentEditorShell } from '@/components/EquipmentEditorShell';
import { useScrollAnchor } from '@/hooks/useScrollAnchor';
import { BuildComments } from '@/components/BuildComments';
import { FormGroup } from '@/components/FormGroup';
import { PreferenceChain } from '@/components/PreferenceChain';
import { Select } from '@/components/Select';
import {
  completeImplementSet,
  findImplementSet,
  implementSlots,
} from '@/pages/silver-palace/components/implementMatch';
import '@/pages/silver-palace/components/ImplementEditorModal.css';

// Preferred-set options: every catalog set, alphabetical (the catalog order).
const SET_OPTIONS = ALL_SP_IMPLEMENT_SETS.map((s) => ({ value: s.id, label: s.name }));

/**
 * Picker options for one slot: every catalog set labelled with the piece it
 * puts in this slot, as the game's inventory names it. A stored id the catalog
 * no longer lists is appended so the selection stays visible and changeable.
 */
function slotOptions(slot: SpImplementSlot, setId: string | null) {
  const options = ALL_SP_IMPLEMENT_SETS.map((s) => ({
    value: s.id,
    label: `${s.name} · ${s.pieces[slot]}`,
  }));
  if (setId !== null && findImplementSet(setId) === null) {
    options.push({ value: setId, label: setId });
  }
  return options;
}

interface ImplementEditorModalProps {
  character: SpTrackedCharacter;
  anchorSlot?: SpImplementSlot;
  onUpdateSlot: (slot: SpImplementSlot, setId: string | null) => void;
  onFillSet: (setId: string) => void;
  onUpdateSetPreferences: (preferences: string[]) => void;
  onUpdateComments: (comments: string) => void;
  onClose: () => void;
}

export function ImplementEditorModal({
  character,
  anchorSlot,
  onUpdateSlot,
  onFillSet,
  onUpdateSetPreferences,
  onUpdateComments,
  onClose,
}: ImplementEditorModalProps) {
  return (
    <EquipmentEditorShell
      title={`Implements — ${character.name}`}
      equipTabLabel="Equip Implements"
      className="implement-editor"
      bodyClassName="implement-editor-body"
      onClose={onClose}
      equipContent={
        <EquipTab
          character={character}
          anchorSlot={anchorSlot}
          onUpdateSlot={onUpdateSlot}
          onFillSet={onFillSet}
        />
      }
      preferencesContent={
        <div className="preferences-tab">
          <div className="pref-section">
            <h3>Preferred Sets</h3>
            <PreferenceChain
              variant="ranked-list"
              values={character.implementSetPreferences}
              options={SET_OPTIONS}
              onChange={onUpdateSetPreferences}
              namePrefix={`implement-pref-${character.id}`}
              addLabel="+ Add Set"
            />
          </div>
          <div className="pref-section">
            <BuildComments
              label="Build Comments"
              value={character.implementComments}
              placeholder="Additional notes about this build..."
              onChange={onUpdateComments}
            />
          </div>
        </div>
      }
    />
  );
}

function EquipTab({
  character,
  anchorSlot,
  onUpdateSlot,
  onFillSet,
}: {
  character: SpTrackedCharacter;
  anchorSlot?: SpImplementSlot;
  onUpdateSlot: (slot: SpImplementSlot, setId: string | null) => void;
  onFillSet: (setId: string) => void;
}) {
  const anchorRef = useScrollAnchor<HTMLDivElement>();
  const complete = completeImplementSet(character);
  // Set Fill offers only preferred sets the catalog lists, in preference order.
  const fillSets = character.implementSetPreferences
    .map(findImplementSet)
    .filter((s) => s !== null);

  return (
    <>
      {fillSets.length > 0 && (
        <div className="equip-slot-card implement-fill-card">
          <div className="equip-slot-header">Set Fill</div>
          <div className="implement-fill-row">
            {fillSets.map((set) => (
              <button
                key={set.id}
                type="button"
                className="btn secondary-action"
                disabled={set.id === complete}
                title={`Equip ${set.name} in all four slots`}
                onClick={() => onFillSet(set.id)}
              >
                {set.name} ×4
              </button>
            ))}
          </div>
        </div>
      )}

      {implementSlots(character).map(({ slot, setId }) => (
        <div
          key={slot}
          ref={slot === anchorSlot ? anchorRef : undefined}
          className="equip-slot-card"
          data-slot={slot}
        >
          <div className="equip-slot-header">{SP_IMPLEMENT_SLOT_LABELS[slot]}</div>
          <FormGroup label="Set">
            <Select
              name={`implement-${slot}-set`}
              value={setId ?? ''}
              placeholder="None"
              options={slotOptions(slot, setId)}
              onChange={(v) => onUpdateSlot(slot, v || null)}
            />
          </FormGroup>
        </div>
      ))}
    </>
  );
}
